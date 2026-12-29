// The Mac side of databand2001.00: window, menus, dialogs and files.
// The interface in ui/ is served from the private address databand://app/ and
// talks to this file through one message handler. Nothing here touches the network.
import Cocoa
import UniformTypeIdentifiers
import WebKit

let appName = "databand2001.00"

final class BenchView: WKWebView {
    /// After the fingers lift, a scroll glides on. Right for the bench, wrong for a dial, so the page can stop it.
    var glides = true
    override func scrollWheel(with e: NSEvent) {
        if e.phase == .began || e.phase == .mayBegin { glides = true }
        if !glides && !e.momentumPhase.isEmpty { return }
        super.scrollWheel(with: e)
    }
    /// Lets the page draw as often as the screen can, 120 times a second on newer MacBooks. WebKit stops at 60 by itself.
    /// The switch is not public, so everything is checked first; without it the app runs at 60.
    static func fullRate(_ p: WKPreferences) {
        let list = NSSelectorFromString("_features"), set = NSSelectorFromString("_setEnabled:forFeature:")
        guard (WKPreferences.self as AnyObject).responds(to: list), p.responds(to: set),
              let all = (WKPreferences.self as AnyObject).perform(list)?.takeUnretainedValue() as? [NSObject],
              let f = all.first(where: { $0.responds(to: NSSelectorFromString("key")) && $0.value(forKey: "key") as? String == "PreferPageRenderingUpdatesNear60FPSEnabled" }),
              let imp = p.method(for: set) else { return }
        typealias Call = @convention(c) (NSObject, Selector, Bool, NSObject) -> Void
        unsafeBitCast(imp, to: Call.self)(p, set, false, f)
    }
}

final class Host: NSObject, NSApplicationDelegate, NSWindowDelegate, NSMenuItemValidation, NSMenuDelegate,
                  WKURLSchemeHandler, WKScriptMessageHandlerWithReply, WKNavigationDelegate, WKUIDelegate {
    var window: NSWindow!
    var web: BenchView!
    let ui = Bundle.main.resourceURL!.appendingPathComponent("ui").standardizedFileURL
    var readable: [String: URL] = [:]      // files the person chose to open
    var writable: [String: URL] = [:]      // places the person chose to save to
    var live = Set<ObjectIdentifier>()     // requests WebKit has not cancelled
    var ready = false
    var waiting: [URL] = []
    var page: [String: Any] = [:]          // what the page last reported: edited, undo, redo, theme

    // MARK: start

    func applicationDidFinishLaunching(_ n: Notification) {
        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(self, forURLScheme: "databand")
        config.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "databand")
        #if TESTING
        let split = 0.0, look = "dark", ink = "black", creator = "''"
        #else
        let split = UserDefaults.standard.double(forKey: "Split")   // width of the bench, 0 as designed
        let look = UserDefaults.standard.string(forKey: "Look") ?? "auto"   // auto follows the Mac
        let name = UserDefaults.standard.string(forKey: "Creator") ?? ""   // who signs the devices
        let creator = (try? JSONEncoder().encode(name)).flatMap { String(data: $0, encoding: .utf8) } ?? "''"
        let ink = UserDefaults.standard.string(forKey: "Ink") == "blue" ? "blue" : "black"
        #endif
        dress(look)
        let theme = NSApp.effectiveAppearance.bestMatch(from: [.aqua, .darkAqua]) == .aqua ? "light" : "dark"
        config.userContentController.addUserScript(WKUserScript(
            source: "window.startTheme='\(look)';window.startSplit=\(split);window.startInk='\(ink)';window.startCreator=\(creator)", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        let frame = NSRect(x: 0, y: 0, width: 1360, height: 820)
        BenchView.fullRate(config.preferences)
        config.preferences.isElementFullscreenEnabled = true
        web = BenchView(frame: frame, configuration: config)
        web.navigationDelegate = self
        web.uiDelegate = self
        web.allowsBackForwardNavigationGestures = false
        web.underPageBackgroundColor = theme == "light" ? .white : .black
        #if TESTING
        let Window = TestWindow.self
        web.setValue(false, forKey: "windowOcclusionDetectionEnabled")
        #else
        let Window = NSWindow.self
        #endif
        window = Window.init(contentRect: frame, styleMask: [.titled, .closable, .miniaturizable, .resizable],
                             backing: .buffered, defer: false)
        window.title = appName
        window.contentMinSize = NSSize(width: 960, height: 600)
        window.contentView = web
        window.delegate = self
        window.isReleasedWhenClosed = false
        window.tabbingMode = .disallowed
        window.collectionBehavior.insert(.fullScreenPrimary)
        window.center()
        #if !TESTING
        window.setFrameAutosaveName("Workbench")
        #endif
        NSApp.mainMenu = makeMenu()
        web.load(URLRequest(url: URL(string: "databand://app/index.html")!))
        window.makeFirstResponder(web)
        #if TESTING
        window.orderBack(nil)
        #else
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
        #endif
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ a: NSApplication) -> Bool { true }
    func windowShouldClose(_ w: NSWindow) -> Bool { mayDiscard() }
    func applicationShouldTerminate(_ a: NSApplication) -> NSApplication.TerminateReply { mayDiscard() ? .terminateNow : .terminateCancel }

    private var discardAgreed = false
    func mayDiscard() -> Bool {
        #if TESTING
        return true
        #else
        guard !discardAgreed, page["edited"] as? Bool == true else { return true }
        let a = NSAlert()
        a.messageText = "Quit without keeping this camera?"
        a.informativeText = "This build cannot save projects yet. Your camera and its variants will be lost. Exported pictures and device files stay."
        a.addButton(withTitle: "Cancel")
        a.addButton(withTitle: "Quit").hasDestructiveAction = true
        discardAgreed = a.runModal() == .alertSecondButtonReturn
        return discardAgreed
        #endif
    }

    /// nil lets the window follow the Mac
    func dress(_ look: String) {
        let a = look == "light" ? NSAppearance(named: .aqua) : look == "dark" ? NSAppearance(named: .darkAqua) : nil
        if NSApp.appearance?.name != a?.name { NSApp.appearance = a }
    }

    // Finder: "Open With", or files dropped on the Dock icon
    func application(_ a: NSApplication, open urls: [URL]) {
        if ready { hand(urls) } else { waiting += urls }
    }
    func hand(_ urls: [URL]) {
        let list = describe(urls)
        if !list.isEmpty { call("opened", ["files": list]) }
    }

    // MARK: files

    /// Folders are replaced by the pictures directly inside them.
    func describe(_ urls: [URL]) -> [[String: String]] {
        var out: [[String: String]] = []
        for u in urls {
            #if !TESTING
            NSDocumentController.shared.noteNewRecentDocumentURL(u)
            #endif
            var files = [u]
            if (try? u.resourceValues(forKeys: [.isDirectoryKey]))?.isDirectory == true {
                let inside = (try? FileManager.default.contentsOfDirectory(at: u, includingPropertiesForKeys: [.contentTypeKey], options: .skipsHiddenFiles)) ?? []
                files = inside.filter { (try? $0.resourceValues(forKeys: [.contentTypeKey]))?.contentType?.conforms(to: .image) == true }
                    .sorted { $0.lastPathComponent.localizedStandardCompare($1.lastPathComponent) == .orderedAscending }
            }
            for f in files {
                let id = UUID().uuidString
                readable[id] = f
                out.append(["id": id, "name": f.lastPathComponent])
            }
        }
        return out
    }

    /// chosen tells an empty folder from a cancelled dialog
    func chooseFiles(_ kind: String, _ done: @escaping ([String: Any]) -> Void) {
        #if TESTING
        if let p = Test.files { done(["files": describe(p), "chosen": true]); return }
        #endif
        let p = NSOpenPanel()
        p.canChooseFiles = true
        if kind == "device" {
            p.message = "Open a device file"
            p.allowedContentTypes = [UTType(filenameExtension: "dbdevice"), .json].compactMap { $0 }
        } else if kind == "folder" {
            p.message = "Open a folder of pictures"
            p.canChooseFiles = false
            p.canChooseDirectories = true
        } else {
            p.message = "Open pictures or a folder of pictures"
            p.allowedContentTypes = [.image]
            p.canChooseDirectories = true
            p.allowsMultipleSelection = true
        }
        p.beginSheetModal(for: window) { r in done(r == .OK ? ["files": self.describe(p.urls), "chosen": true] : ["files": [[String: String]](), "chosen": false]) }
    }

    func chooseTarget(_ name: String, _ done: @escaping (Any?) -> Void) {
        let finish = { (u: URL) in
            let id = UUID().uuidString
            self.writable[id] = u
            done(["id": id, "name": u.lastPathComponent])
        }
        #if TESTING
        if let u = Test.saveTo { finish(u.appendingPathComponent(name)); return }
        #endif
        let p = NSSavePanel()
        p.canCreateDirectories = true
        p.isExtensionHidden = false
        p.nameFieldStringValue = name.replacingOccurrences(of: "/", with: "-")
        if let t = UTType(filenameExtension: (name as NSString).pathExtension) { p.allowedContentTypes = [t] }
        p.beginSheetModal(for: window) { r in
            if r == .OK, let u = p.url { finish(u) } else { done(NSNull()) }
        }
    }

    // MARK: the private address

    func webView(_ w: WKWebView, start task: WKURLSchemeTask) {
        let key = ObjectIdentifier(task)
        live.insert(key)
        let req = task.request, parts = req.url!.pathComponents.filter { $0 != "/" }
        if parts.first == "write", parts.count == 2 {
            let target = writable.removeValue(forKey: parts[1]), body = Host.body(of: req)
            background(task, key) {
                guard let target else { return (404, "text/plain", Data()) }
                do { try body.write(to: target, options: .atomic); return (200, "text/plain", Data()) }
                catch { return (500, "text/plain", Data(error.localizedDescription.utf8)) }
            }
            return
        }
        let url: URL?
        if parts.first == "file", parts.count == 2 { url = readable[parts[1]] }
        else {
            let u = ui.appendingPathComponent(parts.joined(separator: "/")).standardizedFileURL
            url = u.path.hasPrefix(ui.path + "/") ? u : nil
        }
        background(task, key) {
            guard let url else { return (404, "text/plain", Data()) }
            do { return (200, Host.mime(url), try Data(contentsOf: url, options: .mappedIfSafe)) }
            catch { return (404, "text/plain", Data(error.localizedDescription.utf8)) }
        }
    }
    func webView(_ w: WKWebView, stop task: WKURLSchemeTask) { live.remove(ObjectIdentifier(task)) }

    private func background(_ task: WKURLSchemeTask, _ key: ObjectIdentifier, _ work: @escaping () -> (Int, String, Data)) {
        DispatchQueue.global(qos: .userInitiated).async {
            let (status, mime, data) = work()
            DispatchQueue.main.async {
                guard self.live.remove(key) != nil else { return }
                let head = ["Content-Type": mime, "Content-Length": String(data.count), "Cache-Control": "no-store",
                            "X-Content-Type-Options": "nosniff"]
                task.didReceive(HTTPURLResponse(url: task.request.url!, statusCode: status, httpVersion: "HTTP/1.1", headerFields: head)!)
                task.didReceive(data)
                task.didFinish()
            }
        }
    }
    static func body(of r: URLRequest) -> Data {
        if let b = r.httpBody { return b }
        guard let s = r.httpBodyStream else { return Data() }
        s.open(); defer { s.close() }
        var out = Data(), buf = [UInt8](repeating: 0, count: 1 << 20)
        while true { let n = s.read(&buf, maxLength: buf.count); if n <= 0 { break }; out.append(buf, count: n) }
        return out
    }
    static func mime(_ u: URL) -> String {
        switch u.pathExtension.lowercased() {
        case "html": return "text/html; charset=utf-8"
        case "js": return "text/javascript; charset=utf-8"
        case "css": return "text/css; charset=utf-8"
        default: return UTType(filenameExtension: u.pathExtension)?.preferredMIMEType ?? "application/octet-stream"
        }
    }

    // MARK: messages from the page

    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage, replyHandler reply: @escaping (Any?, String?) -> Void) {
        guard m.frameInfo.isMainFrame, let q = m.body as? [String: Any], let what = q["do"] as? String else { reply(nil, "Unknown message"); return }
        switch what {
        case "open": chooseFiles(q["kind"] as? String ?? "") { reply($0, nil) }
        case "save": chooseTarget(q["name"] as? String ?? "databand") { reply($0, nil) }
        case "state":
            page = q
            window.isDocumentEdited = q["edited"] as? Bool == true
            if let t = q["theme"] as? String {
                web.underPageBackgroundColor = t == "light" ? .white : .black
            }
            if let l = q["look"] as? String { dress(l) }
            if let t = q["title"] as? String { window.title = "\(t) — \(appName)" }
            #if !TESTING
            if let l = q["look"] as? String { UserDefaults.standard.set(l, forKey: "Look") }
            if let c = q["creator"] as? String { UserDefaults.standard.set(c, forKey: "Creator") }
            if let i = q["ink"] as? String { UserDefaults.standard.set(i, forKey: "Ink") }
            if let s = q["split"] as? Double { UserDefaults.standard.set(s, forKey: "Split") }
            #endif
            reply(nil, nil)
        case "glide":
            web.glides = q["on"] as? Bool ?? true
            reply(nil, nil)
        case "ready":
            ready = true
            reply(nil, nil)
            if !waiting.isEmpty { hand(waiting); waiting = [] }
            #if TESTING
            Test.run(self)
            #endif
        default:
            #if TESTING
            if Test.message(self, what, q, reply) { return }
            #endif
            reply(nil, "Unknown message")
        }
    }
    func call(_ command: String, _ args: [String: Any] = [:]) {
        web.callAsyncJavaScript("return window.fromMac(command, args)", arguments: ["command": command, "args": args], in: nil, in: .page)
    }

    // MARK: staying inside the app

    func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(a.request.url?.scheme == "databand" ? .allow : .cancel)
    }
    func webView(_ w: WKWebView, didFail n: WKNavigation!, withError e: Error) { failed(e.localizedDescription) }
    func webView(_ w: WKWebView, didFailProvisionalNavigation n: WKNavigation!, withError e: Error) { failed(e.localizedDescription) }
    func webViewWebContentProcessDidTerminate(_ w: WKWebView) {
        ready = false
        page = [:]
        failed("The workbench stopped working and has to start again. This can happen when memory runs out.")
        w.load(URLRequest(url: URL(string: "databand://app/index.html")!))
    }
    func failed(_ why: String) {
        #if TESTING
        print("FAILED \(why)"); exit(3)
        #else
        let a = NSAlert(); a.alertStyle = .warning; a.messageText = appName; a.informativeText = why; a.runModal()
        #endif
    }

    // MARK: menus

    @objc func menuCommand(_ i: NSMenuItem) { if let c = i.representedObject as? String { call(c) } }
    func validateMenuItem(_ i: NSMenuItem) -> Bool {
        guard let c = i.representedObject as? String else { return true }
        guard ready, window.attachedSheet == nil else { return false }
        switch c {
        case "undo", "redo": return typing || page[c] as? Bool ?? false
        case "remove", "saveSelection": return !typing && page[c] as? Bool ?? false
        case "prev", "next": return page["several"] as? Bool ?? false
        case "big", "about", "home", "tidy", "shutter", "hist", "vector", "wave":     // single keys belong to the text while you type
            i.state = (page["on"] as? [String])?.contains(c) == true ? .on : .off
            return !typing
        case "auto", "light", "dark": i.state = page["look"] as? String == c ? .on : .off; return true
        case "mp1", "mp3", "mp6", "mp12", "mp24": i.state = page["mp"] as? String == c ? .on : .off; return true
        case "black", "blue": i.state = page["ink"] as? String == c ? .on : .off; return true
        case "tree", "folder": i.state = (page["on"] as? [String])?.contains(c) == true ? .on : .off; return true
        case "image", "compare", "damage", "relief", "hex": i.state = page["view"] as? String == c ? .on : .off; return true
        default: return true
        }
    }
    var typing: Bool { page["typing"] as? Bool ?? false }

    /// Open Recent. The Mac keeps the list itself, also for the Dock
    func menuNeedsUpdate(_ m: NSMenu) {
        m.removeAllItems()
        let list = NSDocumentController.shared.recentDocumentURLs
        for u in list {
            let i = NSMenuItem(title: FileManager.default.displayName(atPath: u.path), action: #selector(openRecent(_:)), keyEquivalent: "")
            i.target = self; i.toolTip = u.path; i.image = NSWorkspace.shared.icon(forFile: u.path); i.image?.size = NSSize(width: 16, height: 16)
            i.representedObject = u
            m.addItem(i)
        }
        if !list.isEmpty { m.addItem(.separator()) }
        let c = NSMenuItem(title: "Clear Menu", action: list.isEmpty ? nil : #selector(NSDocumentController.clearRecentDocuments(_:)), keyEquivalent: "")
        c.target = NSDocumentController.shared
        m.addItem(c)
    }
    @objc func openRecent(_ i: NSMenuItem) { if ready, let u = i.representedObject as? URL { hand([u]) } }

    func makeMenu() -> NSMenu {
        let bar = NSMenu()
        func menu(_ title: String, _ items: [NSMenuItem]) -> NSMenu {
            let m = NSMenu(title: title), top = NSMenuItem()
            items.forEach(m.addItem); top.submenu = m; bar.addItem(top); return m
        }
        func page(_ t: String, _ c: String, _ key: String = "", _ mods: NSEvent.ModifierFlags = .command) -> NSMenuItem {
            let i = NSMenuItem(title: t, action: #selector(menuCommand(_:)), keyEquivalent: key)
            i.target = self; i.representedObject = c; i.keyEquivalentModifierMask = mods; return i
        }
        func sys(_ t: String, _ s: String, _ key: String = "", _ mods: NSEvent.ModifierFlags = .command) -> NSMenuItem {
            let i = NSMenuItem(title: t, action: Selector((s)), keyEquivalent: key); i.keyEquivalentModifierMask = mods; return i
        }
        _ = menu(appName, [page("About \(appName)", "about"), .separator(),
            sys("Hide \(appName)", "hide:", "h"), sys("Hide Others", "hideOtherApplications:", "h", [.command, .option]), sys("Show All", "unhideAllApplications:"),
            .separator(), sys("Quit \(appName)", "terminate:", "q")])
        let recent = NSMenuItem(title: "Open Recent", action: nil, keyEquivalent: ""), recents = NSMenu(title: "Open Recent")
        recents.delegate = self; recents.autoenablesItems = false; recent.submenu = recents
        _ = menu("File", [page("Open Pictures…", "open", "o"), page("Open Folder…", "openFolder", "O"), recent, .separator(),
            page("Previous Picture in Folder", "prev", "\u{F700}", .option), page("Next Picture in Folder", "next", "\u{F701}", .option), .separator(),
            page("Export Picture…", "export", "e"), .separator(), sys("Close", "performClose:", "w")])
        _ = menu("Edit", [page("Undo", "undo", "z"), page("Redo", "redo", "Z"), .separator(),
            sys("Cut", "cut:", "x"), sys("Copy", "copy:", "c"), sys("Paste", "paste:", "v"), page("Delete", "remove", "\u{8}", []), page("Select All", "selectAll", "a")])
        let sizes = NSMenu(title: "Sensor Size"), sensor = NSMenuItem(title: "Sensor Size", action: nil, keyEquivalent: ""); sensor.submenu = sizes
        [page("1 Megapixel", "mp1"), page("3 Megapixels", "mp3"), page("6 Megapixels", "mp6"), page("12 Megapixels", "mp12"), page("Size of the Picture, up to 24", "mp24")].forEach(sizes.addItem)
        _ = menu("Device", [sensor, .separator(), page("Save Selection as Device…", "saveSelection"), page("Save Camera as Device…", "saveDevice", "s"), page("Import Device…", "openDevice"), .separator(),
            page("Repair All", "repairAll"), page("Shutter", "shutter", "s", [])])
        _ = menu("View", [page("Image", "image", "1"), page("Compare", "compare", "2"), page("Damage", "damage", "3"), page("Relief", "relief", "4"), page("Bytes", "hex", "5"), .separator(),
            page("Variants", "tree", "6"), page("Folder", "folder", "7"), .separator(),
            page("Histogram", "hist", "g", []), page("Vectorscope", "vector", "v", []), page("Audio Wave", "wave", "a", []), .separator(),
            page("Whole Bench", "home", "0", []), page("Clean Up", "tidy", "c", []), page("Picture in Full Screen", "big", "f", []), .separator(),
            page("Automatic", "auto"), page("Light", "light"), page("Dark", "dark"), .separator(), page("Black Ink", "black"), page("Blue Ink", "blue"), .separator(),
            sys("Enter Full Screen", "toggleFullScreen:", "f", [.command, .control])])
        NSApp.windowsMenu = menu("Window", [sys("Minimize", "performMiniaturize:", "m"), sys("Zoom", "performZoom:")])
        NSApp.helpMenu = menu("Help", [page("How It Works", "about", "?", [])])
        return bar
    }
}

let app = NSApplication.shared
#if TESTING
app.setActivationPolicy(.accessory)
#else
app.setActivationPolicy(.regular)
#endif
let host = Host()
app.delegate = host
app.run()
