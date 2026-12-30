// The Mac side of One Hot Pixel: window, menus, dialogs and files.
// The interface in ui/ is served from the private address databand://app/ and
// talks to this file through one message handler. Nothing here touches the network;
// the link for a coffee opens in your browser, and only when you click it.
import AVFoundation
import Cocoa
import UniformTypeIdentifiers
import WebKit

let appName = "One Hot Pixel"
let coffee = "https://buymeacoffee.com/dan.soer"
/// .databand is what projects were called before the app got its name
let projectEndings = ["ohp", "databand"]

final class BenchView: WKWebView {
    /// After the fingers lift, a scroll glides on. Right for the bench, wrong for a dial, so the page can stop it.
    var glides = true
    /// Projects and devices dropped on the window go the same way as from the Finder, so Save knows where they belong
    var dropped: (([URL]) -> Void)?
    override func performDragOperation(_ i: NSDraggingInfo) -> Bool {
        let l = (i.draggingPasteboard.readObjects(forClasses: [NSURL.self], options: [.urlReadingFileURLsOnly: true]) as? [URL]) ?? []
        if let dropped, l.contains(where: { projectEndings.contains($0.pathExtension.lowercased()) || Host.isFilm($0) }) { draggingExited(i); dropped(l); return true }
        return super.performDragOperation(i)
    }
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

/// The top edge of the window, where the bar was: it moves the window, a double click does what the Mac is set to.
final class Grip: NSView {
    override var mouseDownCanMoveWindow: Bool { true }
    override func acceptsFirstMouse(for e: NSEvent?) -> Bool { true }
    override func hitTest(_ p: NSPoint) -> NSView? { window?.styleMask.contains(.fullScreen) == true ? nil : super.hitTest(p) }
    override func mouseDown(with e: NSEvent) {
        guard e.clickCount == 2 else { window?.performDrag(with: e); return }
        switch UserDefaults.standard.string(forKey: "AppleActionOnDoubleClick") {
        case "Minimize": window?.performMiniaturize(nil)
        case "None": break
        default: window?.performZoom(nil)
        }
    }
}

final class Host: NSObject, NSApplicationDelegate, NSWindowDelegate, NSMenuItemValidation, NSMenuDelegate,
                  WKURLSchemeHandler, WKScriptMessageHandlerWithReply, WKNavigationDelegate, WKUIDelegate {
    var window: NSWindow!
    var web: BenchView!
    let ui = Bundle.main.resourceURL!.appendingPathComponent("ui").standardizedFileURL
    var readable: [String: URL] = [:]      // files the person chose to open
    var writable: [String: URL] = [:]      // places the person chose to save to
    var pieces: [String: (file: FileHandle, url: URL)] = [:]   // files that are being written piece by piece
    var opened: [String: FileHandle] = [:] // projects stay open for reading, also when a newer version takes their place
    var projects: [String: (url: URL, mark: Data?)] = [:]      // where Save writes to
    var folders: [String: URL] = [:]       // new folders an export writes into
    var films: [String: Film] = [:], readers: [(key: String, reader: FilmReader)] = [], movies: [String: Movie] = [:]
    var saving: [String: String] = [:]     // place to write -> project
    let store = Store()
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
        let split = 0.0, look = "dark", creator = "''", glass = false, intro = Test.env["DB_INTRO"] != nil
        #else
        let split = UserDefaults.standard.double(forKey: "Split")   // width of the bench, 0 as designed
        let look = UserDefaults.standard.string(forKey: "Look") ?? "auto"   // auto follows the Mac
        let name = UserDefaults.standard.string(forKey: "Creator") ?? ""   // who signs the devices
        let creator = (try? JSONEncoder().encode(name)).flatMap { String(data: $0, encoding: .utf8) } ?? "''"
        let glass = ["on", "left"].contains((UserDefaults.standard.string(forKey: "Glass") ?? "").components(separatedBy: " ")[0])   // the workbench lets the desktop through
        let intro = !UserDefaults.standard.bool(forKey: "Introduced")   // the introduction opens by itself once
        #endif
        let version = Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? ""
        dress(look)
        let theme = NSApp.effectiveAppearance.bestMatch(from: [.aqua, .darkAqua]) == .aqua ? "light" : "dark"
        config.userContentController.addUserScript(WKUserScript(
            source: "window.startTheme='\(look)';window.startSplit=\(split);window.startGlass=\(glass);window.startPlain=\(plain);window.startCreator=\(creator);window.startIntro=\(intro);window.startVersion='\(version)'", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        let frame = NSRect(x: 0, y: 0, width: 1360, height: 820)
        BenchView.fullRate(config.preferences)
        #if !TESTING   // a test never takes the screen away from whoever works on this Mac
        config.preferences.isElementFullscreenEnabled = true
        #endif
        web = BenchView(frame: frame, configuration: config)
        web.navigationDelegate = self
        web.dropped = { [weak self] in self?.hand($0) }
        web.uiDelegate = self
        web.allowsBackForwardNavigationGestures = false
        paper = theme == "light" ? .white : .black
        web.underPageBackgroundColor = paper
        #if TESTING
        let Window = TestWindow.self
        web.setValue(false, forKey: "windowOcclusionDetectionEnabled")
        #else
        let Window = NSWindow.self
        #endif
        window = Window.init(contentRect: frame, styleMask: [.titled, .closable, .miniaturizable, .resizable, .fullSizeContentView],
                             backing: .buffered, defer: false)
        window.title = appName
        // no bar at the top: the buttons stand on the workbench, the top edge still moves the window. The title stays for Mission Control and the Dock
        window.titleVisibility = .hidden
        window.titlebarAppearsTransparent = true
        window.titlebarSeparatorStyle = .none
        // the page would leave room for the bar
        if web.responds(to: Selector(("_setAutomaticallyAdjustsContentInsets:"))) { web.setValue(false, forKey: "automaticallyAdjustsContentInsets") }
        window.contentMinSize = NSSize(width: 960, height: 600)
        let whole = NSView(frame: frame)
        for v in [pane, web!] { v.frame = whole.bounds; v.autoresizingMask = [.width, .height]; whole.addSubview(v) }
        let grip = Grip(frame: NSRect(x: 0, y: frame.height - 28, width: frame.width, height: 28))
        grip.autoresizingMask = [.width, .minYMargin]; whole.addSubview(grip)
        pane.material = .hudWindow; pane.blendingMode = .behindWindow; pane.state = .active; pane.isHidden = true
        window.contentView = whole
        if glass, !plain { clear(true) }
        NSWorkspace.shared.notificationCenter.addObserver(forName: NSWorkspace.accessibilityDisplayOptionsDidChangeNotification, object: nil, queue: .main) { [weak self] _ in
            guard let self, self.ready else { return }
            self.call("plain", ["on": self.plain])
        }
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
        // never seen and never in the way: the page draws as if it were in view, pictures of it come from the page itself
        window.alphaValue = 0; window.ignoresMouseEvents = true; window.hasShadow = false
        window.collectionBehavior = [.transient, .ignoresCycle]
        window.orderBack(nil)
        #else
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
        #endif
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ a: NSApplication) -> Bool { true }
    func windowShouldClose(_ w: NSWindow) -> Bool { mayClose { w.close() } }
    func applicationShouldTerminate(_ a: NSApplication) -> NSApplication.TerminateReply { mayClose { a.terminate(nil) } ? .terminateNow : .terminateCancel }

    private var closing = false, asking = false
    /// Something unsaved, or a project that is just being written: the page waits for it, asks, saves if wanted, and then the app closes after all
    func mayClose(_ then: @escaping () -> Void) -> Bool {
        guard !closing, ready else { return true }
        if asking || window.attachedSheet != nil { return false }
        #if !TESTING
        if page["exporting"] as? Bool == true {
            let a = NSAlert()
            a.messageText = "Stop the export?"
            a.informativeText = "Pictures already written stay. An unfinished clip is not kept."
            a.addButton(withTitle: "Keep Exporting"); a.addButton(withTitle: "Stop and Close")
            if a.runModal() == .alertFirstButtonReturn { return false }
        }
        #endif
        // closing the last window asks for the same again, so the answer is remembered
        guard page["edited"] as? Bool == true || page["saving"] as? Bool == true else { closing = true; return true }
        asking = true
        web.callAsyncJavaScript("return await Project.mayClose()", arguments: [:], in: nil, in: .page) { r in
            self.asking = false
            if case .success(let v) = r, v as? Bool == true { self.closing = true; then() }
        }
        return false
    }
    func askToSave(_ name: String, _ done: @escaping (String) -> Void) {
        #if TESTING
        done(Test.answer)
        #else
        let a = NSAlert()
        a.messageText = "Do you want to save “\(name)”?"
        a.informativeText = "Your changes will be lost if you don’t save them."
        a.addButton(withTitle: "Save"); a.addButton(withTitle: "Cancel")
        a.addButton(withTitle: "Don’t Save").hasDestructiveAction = true
        a.beginSheetModal(for: window) { done($0 == .alertFirstButtonReturn ? "save" : $0 == .alertThirdButtonReturn ? "drop" : "cancel") }
        #endif
    }

    /// The blurred desktop behind the page. It lies under the whole window; what is not glass covers it.
    /// The window itself stays an ordinary one, so its title bar is as solid as ever
    private let pane = NSVisualEffectView()
    private var paper: NSColor = .black
    #if TESTING
    private let plain = false     // the tests switch it themselves, whatever this Mac is set to
    #else
    private var plain: Bool { NSWorkspace.shared.accessibilityDisplayShouldReduceTransparency }
    #endif
    func clear(_ on: Bool) {
        guard pane.isHidden == on else { return }
        pane.isHidden = !on
        web.setValue(!on, forKey: "drawsBackground")
        web.underPageBackgroundColor = on ? .clear : paper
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

    static func isFilm(_ u: URL) -> Bool { UTType(filenameExtension: u.pathExtension)?.conforms(to: .movie) == true }
    /// opens a clip and tells its measures, nil if it can't be read
    func film(_ id: String, _ done: @escaping (Any?) -> Void) {
        if let f = films[id] { done(f.info); return }
        guard let u = readable[id] else { done(NSNull()); return }
        Task { @MainActor in
            guard let f = await Film(u) else { done(NSNull()); return }
            self.films[id] = f
            if self.opened[id] == nil { self.opened[id] = try? FileHandle(forReadingFrom: u) }
            done(f.info)
        }
    }
    /// every worker reads on its own, so nobody makes another one jump
    func reader(_ lane: String, _ id: String, _ w: Int, _ h: Int) -> FilmReader? {
        guard let f = films[id], w > 0, h > 0, w * h <= 40_000_000 else { return nil }
        let key = "\(lane)/\(id)/\(w)x\(h)"
        if let i = readers.firstIndex(where: { $0.key == key }) { let r = readers.remove(at: i); readers.append(r); return r.reader }
        let r = FilmReader(f, w, h)
        readers.append((key, r)); if readers.count > 9 { readers.removeFirst() }
        return r
    }

    /// Folders are replaced by the pictures directly inside them.
    func describe(_ urls: [URL]) -> [[String: Any]] {
        var out: [[String: Any]] = []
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
                if projectEndings.contains(f.pathExtension.lowercased()) {
                    opened[id] = try? FileHandle(forReadingFrom: f)
                    projects[id] = (f, try? f.bookmarkData())
                }
                var e: [String: Any] = ["id": id, "name": f.lastPathComponent, "size": (try? f.resourceValues(forKeys: [.fileSizeKey]))?.fileSize ?? 0]
                if Host.isFilm(f) { e["clip"] = true }
                if f != u { e["dir"] = u.lastPathComponent }
                out.append(e)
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
        } else {
            p.message = "Open pictures, a folder of pictures, a clip, a project or a device"
            p.allowedContentTypes = [.image, .movie] + (projectEndings + ["dbdevice"]).compactMap { UTType(filenameExtension: $0) }
            p.canChooseDirectories = true
            p.allowsMultipleSelection = true
        }
        p.beginSheetModal(for: window) { r in done(r == .OK ? ["files": self.describe(p.urls), "chosen": true] : ["files": [[String: Any]](), "chosen": false]) }
    }

    /// Where the project is now, even if it was renamed or moved in the Finder. Not in the Trash
    func place(_ id: String) -> URL? {
        guard let p = projects[id] else { return nil }
        if FileManager.default.fileExists(atPath: p.url.path) { return p.url }
        var old = false
        guard let m = p.mark, let u = try? URL(resolvingBookmarkData: m, options: [.withoutUI, .withoutMounting], bookmarkDataIsStale: &old),
              FileManager.default.fileExists(atPath: u.path), !u.path.contains("/.Trash") else { return nil }
        return u
    }
    /// project: save to its own place without asking
    func chooseTarget(_ name: String, project: String? = nil, _ done: @escaping (Any?) -> Void) {
        let finish = { (u: URL) in
            let id = UUID().uuidString
            self.writable[id] = u
            var r = ["id": id, "name": u.lastPathComponent]
            if projectEndings.contains(u.pathExtension.lowercased()) {
                let doc = project ?? UUID().uuidString
                self.saving[id] = doc; r["doc"] = doc
            }
            done(r)
        }
        if let project, let u = place(project) { finish(u); return }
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

    /// Asks where, and makes a new folder there. Nothing that exists is touched
    func newFolder(_ name: String, _ done: @escaping (Any?) -> Void) {
        let make = { (at: URL) in
            let n = name.replacingOccurrences(of: "/", with: "-"), fm = FileManager.default
            var u = at.appendingPathComponent(n), i = 2
            while fm.fileExists(atPath: u.path) { u = at.appendingPathComponent("\(n) \(i)"); i += 1 }
            do {
                try fm.createDirectory(at: u, withIntermediateDirectories: false)
                let id = UUID().uuidString
                self.folders[id] = u
                done(["id": id, "name": u.lastPathComponent])
            } catch { self.failed(error.localizedDescription); done(NSNull()) }
        }
        #if TESTING
        if let u = Test.saveTo { make(u); return }
        #endif
        let p = NSOpenPanel()
        p.canChooseFiles = false; p.canChooseDirectories = true; p.canCreateDirectories = true
        p.message = "Where should the new folder “\(name)” go?"
        p.prompt = "Export"
        p.beginSheetModal(for: window) { r in if r == .OK, let u = p.url { make(u) } else { done(NSNull()) } }
    }

    // MARK: the private address

    func webView(_ w: WKWebView, start task: WKURLSchemeTask) {
        let key = ObjectIdentifier(task)
        live.insert(key)
        let req = task.request, parts = req.url!.pathComponents.filter { $0 != "/" }
        // a piece of a large file. It grows beside its place and only takes it when it is complete
        if parts.first == "piece", parts.count == 2 {
            let id = parts[1], body = Host.body(of: req)
            var why = "The file could not be written."
            if pieces[id] == nil, let target = writable[id] {
                do {
                    let dir = try FileManager.default.url(for: .itemReplacementDirectory, in: .userDomainMask, appropriateFor: target, create: true)
                    let u = dir.appendingPathComponent(target.lastPathComponent)
                    try Data().write(to: u)
                    pieces[id] = (try FileHandle(forWritingTo: u), u)
                } catch { why = error.localizedDescription }
            }
            let to = pieces[id]
            background(task, key) {
                guard let to else { return (500, "text/plain", Data(why.utf8)) }
                do { try to.file.write(contentsOf: body); return (200, "text/plain", Data()) }
                catch { return (500, "text/plain", Data(error.localizedDescription.utf8)) }
            }
            return
        }
        if parts.first == "write", parts.count == 2 {
            let target = writable.removeValue(forKey: parts[1]), body = Host.body(of: req)
            let grown = pieces.removeValue(forKey: parts[1]), doc = saving.removeValue(forKey: parts[1])
            background(task, key) {
                guard let target else { return (404, "text/plain", Data()) }
                do {
                    if let grown {
                        defer { try? FileManager.default.removeItem(at: grown.url.deletingLastPathComponent()) }
                        try grown.file.write(contentsOf: body)
                        try grown.file.synchronize(); try grown.file.close()
                        if FileManager.default.fileExists(atPath: target.path) { _ = try FileManager.default.replaceItemAt(target, withItemAt: grown.url) }
                        else { try FileManager.default.moveItem(at: grown.url, to: target) }
                    } else { try body.write(to: target, options: .atomic) }
                    if let doc {
                        let mark = try? target.bookmarkData()
                        DispatchQueue.main.async {
                            self.projects[doc] = (target, mark)
                            #if !TESTING
                            NSDocumentController.shared.noteNewRecentDocumentURL(target)
                            #endif
                        }
                    }
                    return (200, "text/plain", Data())
                } catch { return (500, "text/plain", Data(error.localizedDescription.utf8)) }
            }
            return
        }
        if parts.first == "into", parts.count == 3 {
            let dir = folders[parts[1]], body = Host.body(of: req), name = parts[2].replacingOccurrences(of: "/", with: "-")
            background(task, key) {
                guard let dir, !name.hasPrefix(".") else { return (404, "text/plain", Data()) }
                // two pictures can have the same name with a different ending
                let base = (name as NSString).deletingPathExtension, ext = (name as NSString).pathExtension
                var u = dir.appendingPathComponent(name), i = 2
                while FileManager.default.fileExists(atPath: u.path) { u = dir.appendingPathComponent("\(base) \(i).\(ext)"); i += 1 }
                do { try body.write(to: u, options: .atomic); return (200, "text/plain; charset=utf-8", Data(u.lastPathComponent.utf8)) }
                catch { return (500, "text/plain", Data(error.localizedDescription.utf8)) }
            }
            return
        }
        // one frame of a clip: /frame/who asks/clip/width/height/number
        if parts.first == "frame", parts.count == 6 {
            let r = reader(parts[1], parts[2], Int(parts[3]) ?? 0, Int(parts[4]) ?? 0), f = Int(parts[5]) ?? -1
            background(task, key) {
                guard let r, f >= 0, let d = autoreleasepool(invoking: { r.frame(f) }) else { return (404, "text/plain", Data("This frame could not be read.".utf8)) }
                return (200, "application/octet-stream", d)
            }
            return
        }
        if parts.first == "movie", parts.count == 2 {
            let m = movies[parts[1]], body = Host.body(of: req)
            background(task, key) {
                guard let m else { return (404, "text/plain", Data()) }
                do { try autoreleasepool { try m.add(body) }; return (200, "text/plain", Data()) }
                catch { return (500, "text/plain", Data(error.localizedDescription.utf8)) }
            }
            return
        }
        if parts.first == "keep", parts.count == 2 {
            let body = Host.body(of: req), store = store
            background(task, key) {
                do { try store.keep(parts[1], body); return (200, "text/plain", Data()) }
                catch { return (500, "text/plain", Data(error.localizedDescription.utf8)) }
            }
            return
        }
        // a part of a project: /file/id/from/length
        if parts.first == "file", parts.count == 4 {
            // a clip nobody has looked at yet is not open
            let f = opened[parts[1]] ?? readable[parts[1]].flatMap { try? FileHandle(forReadingFrom: $0) }, from = Int(parts[2]) ?? -1, n = Int(parts[3]) ?? -1
            background(task, key) {
                guard let f, from >= 0, n >= 0, n <= 1 << 30, let d = Host.read(f, from, n) else { return (404, "text/plain", Data("The project could not be read.".utf8)) }
                return (200, "application/octet-stream", d)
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
    /// nil if the file ends before that
    static func read(_ f: FileHandle, _ from: Int, _ n: Int) -> Data? {
        let end = (try? f.seekToEnd()) ?? 0
        guard UInt64(from) + UInt64(n) <= end else { return nil }
        var d = Data(count: n), at = 0
        while at < n {
            let k = d.withUnsafeMutableBytes { pread(f.fileDescriptor, $0.baseAddress! + at, n - at, off_t(from + at)) }
            if k <= 0 { return nil }
            at += k
        }
        return d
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
        case "save": chooseTarget(q["name"] as? String ?? "Project.ohp", project: q["project"] as? String) { reply($0, nil) }
        case "film": film(q["id"] as? String ?? "") { reply($0, nil) }
        case "cuts":
            guard let f = films[q["id"] as? String ?? ""] else { reply([Int](), nil); return }
            DispatchQueue.global(qos: .userInitiated).async { let c = f.cuts(); DispatchQueue.main.async { reply(c, nil) } }
        case "sample":                                 // the clip that comes with the app
            let id = UUID().uuidString; readable[id] = ui.appendingPathComponent("samples/waves.mov"); reply(id, nil)
        case "carve":                                  // a clip out of a project, because only a file of its own can be played
            guard let f = opened[q["id"] as? String ?? ""], let at = q["at"] as? Int, let n = q["size"] as? Int, let name = q["name"] as? String else { reply(NSNull(), nil); return }
            DispatchQueue.global(qos: .userInitiated).async {
                let u = self.store.clip((name as NSString).pathExtension, n) { Host.read(f, at + $0, $1) }
                DispatchQueue.main.async {
                    guard let u else { reply(NSNull(), nil); return }
                    let id = UUID().uuidString; self.readable[id] = u; reply(id, nil)
                }
            }
        case "saveMovie":
            let s = q["step"] as? [Int] ?? [1, 25], w = q["w"] as? Int ?? 0, h = q["h"] as? Int ?? 0
            chooseTarget(q["name"] as? String ?? "Clip.mp4") { r in
                guard let r = r as? [String: String], let id = r["id"], let u = self.writable.removeValue(forKey: id) else { reply(NSNull(), nil); return }
                do { self.movies[id] = try Movie(u, w, h, CMTime(value: Int64(s[0]), timescale: Int32(s[1])), proRes: q["proRes"] as? Bool == true, alpha: q["alpha"] as? Bool == true); reply(r, nil) }
                catch { reply(nil, error.localizedDescription) }
            }
        case "movieDone":
            readers.removeAll { $0.key.hasPrefix("film") }     // the export has read its last frame
            guard let m = movies.removeValue(forKey: q["id"] as? String ?? "") else { reply(nil, nil); return }
            m.finish(q["keep"] as? Bool == true) { reply($0 ?? NSNull(), nil) }
        case "saveFolder": newFolder(q["name"] as? String ?? "Pictures") { reply($0, nil) }
        case "folderDone":                             // an export that wrote nothing leaves no empty folder
            if let id = q["id"] as? String, let u = folders.removeValue(forKey: id),
               (try? FileManager.default.contentsOfDirectory(atPath: u.path))?.isEmpty == true { try? FileManager.default.removeItem(at: u) }
            reply(nil, nil)
        case "drop":                                   // a file that was begun and is not wanted any more
            if let id = q["id"] as? String {
                writable[id] = nil; saving[id] = nil
                if let p = pieces.removeValue(forKey: id) { try? p.file.close(); try? FileManager.default.removeItem(at: p.url.deletingLastPathComponent()) }
            }
            reply(nil, nil)
        case "ask": askToSave(q["name"] as? String ?? appName) { reply($0, nil) }
        case "keep":
            let paths = (q["paths"] as? [String: String] ?? [:]).compactMapValues { readable[$0]?.path }
            let project = (q["doc"] as? String).flatMap { place($0)?.path }
            store.write(q["json"] as? String ?? "", paths, project) { reply($0, nil) }
        case "forget": store.forget { reply(true, nil) }
        case "alive": store.alive(); reply(nil, nil)
        case "recover": recover { reply($0, nil) }
        case "devices": reply(store.devices(), nil)
        case "keepDevice": reply(store.add(q["name"] as? String ?? "", q["text"] as? String ?? "") as Any? ?? NSNull(), nil)
        case "dropDevice": reply(store.trash(q["file"] as? String ?? ""), nil)
        case "state":
            page = q
            // shortcuts without ⌘ are off while someone types or a window of the page is open, so that every letter reaches the field
            for (i, key) in plainKeys { i.keyEquivalent = typing || page["box"] as? Bool == true ? "" : key }
            window.isDocumentEdited = q["edited"] as? Bool == true
            if let t = q["theme"] as? String {
                paper = t == "light" ? .white : .black
                if pane.isHidden { web.underPageBackgroundColor = paper }
            }
            if let l = q["look"] as? String { dress(l) }
            clear(q["clear"] as? Bool ?? false)
            if let t = q["title"] as? String { window.title = "\(t) — \(appName)" }
            #if !TESTING
            if let l = q["look"] as? String { UserDefaults.standard.set(l, forKey: "Look") }
            if let c = q["creator"] as? String { UserDefaults.standard.set(c, forKey: "Creator") }
            if let g = q["glass"] as? Bool { UserDefaults.standard.set(g ? "on" : "", forKey: "Glass") }
            if let s = q["split"] as? Double { UserDefaults.standard.set(s, forKey: "Split") }
            #endif
            reply(nil, nil)
        case "coffee":                                 // the one link that leaves the app. The address is fixed here, the page can't choose one
            #if TESTING
            print("BROWSER \(coffee)")
            #else
            NSWorkspace.shared.open(URL(string: coffee)!)
            #endif
            reply(true, nil)
        case "introduced":
            #if TESTING
            print("INTRODUCED")
            #else
            UserDefaults.standard.set(true, forKey: "Introduced")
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
    /// What was not saved when the app stopped last time. If bringing it back stopped the app too, the person decides
    func recover(_ done: @escaping (Any?) -> Void) {
        guard let w = store.left() else { done(NSNull()); return }
        let give = {
            self.store.trying()
            var files: [String: [String: Any]] = [:], doc: Any = NSNull()
            for (k, u) in w.files {
                let id = UUID().uuidString
                self.readable[id] = u
                files[k] = ["id": id, "size": (try? u.resourceValues(forKeys: [.fileSizeKey]))?.fileSize ?? 0, "own": u.pathExtension == "bin"]
            }
            if let p = w.project {
                let id = UUID().uuidString
                self.projects[id] = (p, try? p.bookmarkData()); doc = ["id": id, "name": p.lastPathComponent]
            }
            done(["json": w.json, "files": files, "doc": doc])
        }
        guard w.tried else { give(); return }
        #if TESTING
        if Test.answer == "drop" { store.toTrash(); done(NSNull()) } else { give() }
        #else
        let a = NSAlert()
        a.messageText = "Bring back your unsaved work?"
        a.informativeText = "\(appName) stopped while it was doing that last time. If you start fresh, the unsaved work goes to the Trash."
        a.addButton(withTitle: "Bring Back"); a.addButton(withTitle: "Start Fresh")
        if a.runModal() == .alertFirstButtonReturn { give() } else { store.toTrash(); done(NSNull()) }
        #endif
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
        failed("The workbench stopped working and has to start again. This can happen when memory runs out. Unsaved work comes back by itself.")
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

    @objc func menuCommand(_ i: NSMenuItem) {
        // a letter that is held down counts once. With ⌘ or ⌥ it may repeat, as for undo or the next picture
        if let e = NSApp.currentEvent, e.type == .keyDown, e.isARepeat, i.keyEquivalentModifierMask.isEmpty { return }
        // a plain key, not a click in the menu bar: see fromMac in ui/app.js
        let clicked = [.leftMouseUp, .leftMouseDown, .rightMouseUp].contains(NSApp.currentEvent?.type)
        let plain = !clicked && !i.keyEquivalent.isEmpty && i.keyEquivalentModifierMask.isEmpty
        if let c = i.representedObject as? String { call(c, ["key": plain]) }
    }
    func validateMenuItem(_ i: NSMenuItem) -> Bool {
        guard let c = i.representedObject as? String else { return true }
        guard ready, window.attachedSheet == nil else { return false }
        // a window of the page is open: only what works while you type in it
        if page["box"] as? Bool == true { return typing && ["undo", "redo", "selectAll"].contains(c) }
        switch c {
        case "undo", "redo": return typing || page[c] as? Bool ?? false
        case "remove": return !typing && page[c] as? Bool ?? false
        case "prev", "next": return page["several"] as? Bool ?? false
        case "big", "about": return !typing     // single keys belong to the text while you type
        case "auto", "light", "dark": i.state = page["look"] as? String == c ? .on : .off; return true
        case "glass":
            i.state = page["glass"] as? Bool == true ? .on : .off
            i.toolTip = plain ? "Reduce transparency is on in System Settings, so nothing shows through." : nil
            return !plain
        default: return true
        }
    }
    var plainKeys: [(NSMenuItem, String)] = []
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
            i.target = self; i.representedObject = c; i.keyEquivalentModifierMask = mods
            if mods.isEmpty, !key.isEmpty { plainKeys.append((i, key)) }
            return i
        }
        func sys(_ t: String, _ s: String, _ key: String = "", _ mods: NSEvent.ModifierFlags = .command) -> NSMenuItem {
            let i = NSMenuItem(title: t, action: Selector((s)), keyEquivalent: key); i.keyEquivalentModifierMask = mods; return i
        }
        let looks = NSMenu(title: "Appearance"), appearance = NSMenuItem(title: "Appearance", action: nil, keyEquivalent: ""); appearance.submenu = looks
        [page("Automatic", "auto"), page("Light", "light"), page("Dark", "dark"), .separator(), page("Glass Workbench", "glass")].forEach(looks.addItem)
        // what the bench and the picture have buttons for has no menu. The keys still work: their items are there, but nobody sees them
        let unseen = [page("Undo", "undo", "z"), page("Redo", "redo", "Z"), sys("Cut", "cut:", "x"), sys("Copy", "copy:", "c"), sys("Paste", "paste:", "v"),
            page("Delete", "remove", "\u{8}", []), page("Select All", "selectAll", "a"),
            page("Previous Picture", "prev", "\u{F700}", .option), page("Next Picture", "next", "\u{F701}", .option),
            page("Show Picture Only", "big", "f", []),
            sys("Enter Full Screen", "toggleFullScreen:", "f", [.command, .control]), sys("Minimize", "performMiniaturize:", "m")]
        unseen.forEach { $0.isHidden = true; $0.allowsKeyEquivalentWhenHidden = true }
        _ = menu(appName, [page("About \(appName)", "about"), .separator(), appearance, .separator(),
            sys("Hide \(appName)", "hide:", "h"), sys("Hide Others", "hideOtherApplications:", "h", [.command, .option]), sys("Show All", "unhideAllApplications:"),
            .separator(), sys("Quit \(appName)", "terminate:", "q")] + unseen)
        let recent = NSMenuItem(title: "Open Recent", action: nil, keyEquivalent: ""), recents = NSMenu(title: "Open Recent")
        recents.delegate = self; recents.autoenablesItems = false; recent.submenu = recents
        _ = menu("File", [page("New Project", "new"), page("Open…", "open", "o"), recent, .separator(),
            page("Save Project", "save", "s"), page("Save Project As…", "saveAs", "S"), .separator(),
            page("Export…", "export", "e"), .separator(), sys("Close", "performClose:", "w")])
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
