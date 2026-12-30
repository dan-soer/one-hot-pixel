// Only in the test build: lets tests/ui.js drive the real window with real mouse and key events.
import Cocoa
import WebKit

/// Behaves as if it were in front, so the tests run behind your own windows and nothing you do disturbs them.
final class TestWindow: NSWindow {
    override var isKeyWindow: Bool { true }
    override var isMainWindow: Bool { true }
    // the same size on every Mac, also where the screen is smaller than the window
    override func constrainFrameRect(_ frameRect: NSRect, to screen: NSScreen?) -> NSRect { frameRect }
}

/// The page asks the system which mouse button is down. Clicking anywhere else on this Mac during a test would then
/// swallow a press or a release here, so the test build answers with the button of the test itself.
extension NSEvent {
    static var testButtons = 0
    @objc class func testPressedMouseButtons() -> Int { testButtons }
}

enum Test {
    static let env = ProcessInfo.processInfo.environment
    static var files: [URL]? { env["DB_FILES"].map { $0.split(separator: ":").map { URL(fileURLWithPath: String($0)) } } }
    static var saveTo: URL? { env["DB_OUT"].map { URL(fileURLWithPath: $0) } }
    static var answer = env["DB_ANSWER"] ?? "cancel"     // what the person would click in a question
    static func run(_ h: Host) {
        guard let p = env["DB_TEST"], let js = try? String(contentsOfFile: p, encoding: .utf8) else { return }
        // the real mouse must not join in: a small move between press and release would turn a click into a drag
        NSEvent.addLocalMonitorForEvents(matching: [.mouseMoved, .leftMouseDown, .leftMouseUp, .leftMouseDragged, .scrollWheel, .mouseEntered, .mouseExited]) { _ in nil }
        method_setImplementation(class_getClassMethod(NSEvent.self, #selector(getter: NSEvent.pressedMouseButtons))!,
                                 method_getImplementation(class_getClassMethod(NSEvent.self, #selector(NSEvent.testPressedMouseButtons))!))
        DispatchQueue.main.asyncAfter(deadline: .now() + 75) { print("FAIL timeout"); exit(2) }
        h.web.callAsyncJavaScript(js, arguments: [:], in: nil, in: .page) { r in
            if case .failure(let e) = r { print("FAIL \((e as NSError).userInfo)"); exit(1) }
            exit(0)
        }
    }
    static func message(_ h: Host, _ what: String, _ q: [String: Any], _ reply: @escaping (Any?, String?) -> Void) -> Bool {
        let w = h.window!, now = ProcessInfo.processInfo.systemUptime
        func at() -> NSPoint { NSPoint(x: q["x"] as! Double, y: Double(h.web.bounds.height) - (q["y"] as! Double)) }
        switch what {
        case "log": print(q["text"] as? String ?? ""); fflush(stdout)
        case "size": w.setContentSize(NSSize(width: q["w"] as! Double, height: q["h"] as! Double))
        case "mouse":
            let t: NSEvent.EventType = ["down": .leftMouseDown, "up": .leftMouseUp, "drag": .leftMouseDragged][q["type"] as! String]!
            let e = NSEvent.mouseEvent(with: t, location: at(), modifierFlags: [], timestamp: now, windowNumber: w.windowNumber, context: nil, eventNumber: 0, clickCount: 1, pressure: t == .leftMouseUp ? 0 : 1)!
            NSEvent.testButtons = t == .leftMouseUp ? 0 : 1
            switch t { case .leftMouseDown: h.web.mouseDown(with: e); case .leftMouseUp: h.web.mouseUp(with: e); default: h.web.mouseDragged(with: e) }
        case "wheel":
            let e = CGEvent(scrollWheelEvent2Source: nil, units: .pixel, wheelCount: 2, wheel1: Int32(q["dy"] as! Double), wheel2: Int32(q["dx"] as? Double ?? 0), wheel3: 0)!
            e.flags = []   // a key that happens to be held on this Mac has nothing to do with it
            e.setIntegerValueField(.scrollWheelEventIsContinuous, value: 1)
            e.setIntegerValueField(.scrollWheelEventScrollPhase, value: Int64(q["phase"] as? Int ?? 0))     // 1 began, 2 moved, 4 ended
            e.setIntegerValueField(.scrollWheelEventMomentumPhase, value: Int64(q["glide"] as? Int ?? 0))   // 1 began, 2 goes on, 3 ended
            if q["natural"] as? Bool == true { e.setIntegerValueField(CGEventField(rawValue: 137)!, value: 1) }          // the Mac's natural scrolling
            // an event made this way belongs to no window, so its place on the screen is taken as the place in the window
            e.location = CGPoint(x: at().x, y: NSScreen.screens[0].frame.height - at().y)
            if let n = NSEvent(cgEvent: e) { h.web.scrollWheel(with: n) }
        case "key": // through the menu first, exactly like a key press
            var f: NSEvent.ModifierFlags = []; if q["cmd"] as? Bool == true { f.insert(.command) }; if q["shift"] as? Bool == true { f.insert(.shift) }; if q["alt"] as? Bool == true { f.insert(.option) }
            let c = q["key"] as! String
            for t in [NSEvent.EventType.keyDown, .keyUp] {
                let e = NSEvent.keyEvent(with: t, location: .zero, modifierFlags: f, timestamp: now, windowNumber: w.windowNumber, context: nil, characters: c, charactersIgnoringModifiers: c, isARepeat: false, keyCode: UInt16(q["code"] as? Int ?? 0))!
                if t == .keyUp || !NSApp.mainMenu!.performKeyEquivalent(with: e) { w.sendEvent(e) }
            }
        case "answer": answer = q["text"] as! String
        case "close": DispatchQueue.main.async { w.performClose(nil) }
        case "crash": kill(getpid(), SIGKILL)
        case "list": reply((try? FileManager.default.contentsOfDirectory(atPath: saveTo!.appendingPathComponent(q["name"] as! String).path))?.sorted(), nil); return true
        case "peek": reply(h.describe([saveTo!.appendingPathComponent(q["name"] as! String)]), nil); return true
        case "exists": reply(FileManager.default.fileExists(atPath: saveTo!.appendingPathComponent(q["name"] as! String).path), nil); return true
        case "move": try? FileManager.default.moveItem(at: saveTo!.appendingPathComponent(q["name"] as! String), to: saveTo!.appendingPathComponent(q["to"] as! String))
        case "finder": h.application(NSApp, open: Test.files ?? [])
        case "bar": reply(NSApp.mainMenu!.items.map { $0.submenu!.title }, nil); return true
        case "menus": reply(NSApp.mainMenu!.items.flatMap { $0.submenu!.items }.flatMap { [$0] + ($0.submenu?.items ?? []) }.filter { $0.representedObject != nil }.map { [$0.title, h.validateMenuItem($0), $0.isHidden] as [Any] }, nil); return true
        case "shot":
            h.web.takeSnapshot(with: nil) { im, _ in
                if let t = im?.tiffRepresentation, let p = NSBitmapImageRep(data: t)?.representation(using: .png, properties: [:]) {
                    try? p.write(to: saveTo!.appendingPathComponent((q["name"] as! String) + ".png"))
                }
                reply(true, nil)
            }
            return true
        default: return false
        }
        reply(true, nil)
        return true
    }
}
