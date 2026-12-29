// What the app keeps for itself in Application Support: unsaved work, in case it stops, and the shelf of devices.
import Foundation

final class Store {
    private let home: URL, disk = DispatchQueue(label: "store"), fm = FileManager.default
    private var now: URL { home.appendingPathComponent("Recovery") }
    /// what a crash left behind moves here: its pictures are still in use while the new state is written
    private var old: URL { home.appendingPathComponent("Recovery before") }
    private var shelf: URL { home.appendingPathComponent("Devices") }
    /// clips that came inside a project. Whatever unsaved work does not need is removed at the next start
    private var clips: URL { home.appendingPathComponent("Clips") }
    private var tried: URL { home.appendingPathComponent("tried") }

    init() {
        #if TESTING
        let e = ProcessInfo.processInfo.environment
        home = e["DB_SUPPORT"].map { URL(fileURLWithPath: $0) } ?? URL(fileURLWithPath: e["DB_OUT"] ?? NSTemporaryDirectory()).appendingPathComponent("support")
        #else
        // whoever used the app under its first name has devices and unsaved work there, and that work names its files by
        // their full path. So the folder stays where it is
        let all = fm.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0], before = all.appendingPathComponent("databand2001.00")
        home = fm.fileExists(atPath: before.path) ? before : all.appendingPathComponent(appName)
        #endif
    }

    // MARK: unsaved work

    private struct Work: Codable { var json: String; var paths: [String: String]; var project: String? }
    private func plain(_ s: String) -> Bool { !s.isEmpty && s.count < 40 && s.allSatisfy { $0.isASCII && ($0.isLetter || $0.isNumber) } }

    /// a copy of a picture. The page writes it before the state that needs it
    func keep(_ name: String, _ d: Data) throws {
        guard plain(name) else { throw CocoaError(.fileWriteInvalidFileName) }
        try disk.sync {
            try fm.createDirectory(at: now, withIntermediateDirectories: true)
            try d.write(to: now.appendingPathComponent(name + ".bin"), options: .atomic)
        }
    }
    func write(_ json: String, _ paths: [String: String], _ project: String?, _ done: @escaping (Bool) -> Void) {
        disk.async { [self] in
            var ok = false
            if let d = try? JSONEncoder().encode(Work(json: json, paths: paths, project: project)) {
                try? fm.createDirectory(at: now, withIntermediateDirectories: true)
                ok = (try? d.write(to: now.appendingPathComponent("work.json"), options: .atomic)) != nil
            }
            DispatchQueue.main.async { done(ok) }
        }
    }
    /// Saved, or not wanted. The pictures stay until the next start, this session may still read them
    func forget(_ done: @escaping () -> Void) {
        disk.async { [self] in
            for d in [now, old] { try? fm.removeItem(at: d.appendingPathComponent("work.json")) }
            try? fm.removeItem(at: tried)
            DispatchQueue.main.async(execute: done)
        }
    }
    func left() -> (json: String, files: [String: URL], project: URL?, tried: Bool)? {
        disk.sync {
            let has = { (d: URL) in self.fm.fileExists(atPath: d.appendingPathComponent("work.json").path) }
            if has(now) { try? fm.removeItem(at: old); try? fm.moveItem(at: now, to: old) }
            guard has(old), let d = try? Data(contentsOf: old.appendingPathComponent("work.json")), let w = try? JSONDecoder().decode(Work.self, from: d) else {
                for d in [now, old, clips] { try? fm.removeItem(at: d) }
                return nil
            }
            var files = w.paths.mapValues { URL(fileURLWithPath: $0) }.filter { fm.isReadableFile(atPath: $0.value.path) }
            let used = Set(files.values.map { $0.lastPathComponent })
            for f in (try? fm.contentsOfDirectory(at: clips, includingPropertiesForKeys: nil)) ?? [] where !used.contains(f.lastPathComponent) { try? fm.removeItem(at: f) }
            for f in (try? fm.contentsOfDirectory(at: old, includingPropertiesForKeys: nil)) ?? [] where f.pathExtension == "bin" {
                files[f.deletingPathExtension().lastPathComponent] = f
            }
            return (w.json, files, w.project.map { URL(fileURLWithPath: $0) }.flatMap { fm.fileExists(atPath: $0.path) ? $0 : nil }, fm.fileExists(atPath: tried.path))
        }
    }
    func clip(_ ending: String, _ size: Int, _ read: (Int, Int) -> Data?) -> URL? {
        let e = ending.count < 8 && ending.allSatisfy { $0.isASCII && ($0.isLetter || $0.isNumber) } && !ending.isEmpty ? ending : "mov"
        let u = clips.appendingPathComponent(UUID().uuidString + "." + e)
        do {
            try fm.createDirectory(at: clips, withIntermediateDirectories: true)
            try Data().write(to: u)
            let f = try FileHandle(forWritingTo: u); defer { try? f.close() }
            var at = 0
            while at < size { let n = min(1 << 24, size - at); guard let d = read(at, n) else { throw CocoaError(.fileReadCorruptFile) }; try f.write(contentsOf: d); at += n }
            return u
        } catch { try? fm.removeItem(at: u); return nil }
    }
    private func away(_ u: URL) -> Bool {
        #if TESTING
        return (try? fm.removeItem(at: u)) != nil      // nothing from a test belongs in your Trash
        #else
        return (try? fm.trashItem(at: u, resultingItemURL: nil)) != nil
        #endif
    }
    func trying() { try? Data().write(to: tried) }
    func alive() { try? fm.removeItem(at: tried) }
    func toTrash() {
        disk.sync {
            for d in [now, old] where fm.fileExists(atPath: d.path) { _ = away(d) }
            try? fm.removeItem(at: tried)
        }
    }

    // MARK: the shelf of devices

    /// the newest first
    func devices() -> [[String: String]] {
        let k: Set<URLResourceKey> = [.creationDateKey, .fileSizeKey]
        let l = ((try? fm.contentsOfDirectory(at: shelf, includingPropertiesForKeys: Array(k), options: .skipsHiddenFiles)) ?? []).filter { $0.pathExtension == "dbdevice" }
        let date = { (u: URL) in (try? u.resourceValues(forKeys: k))?.creationDate ?? .distantPast }
        return l.sorted { date($0) > date($1) }.compactMap { u in
            guard let n = (try? u.resourceValues(forKeys: k))?.fileSize, n < 5_000_000, let t = try? String(contentsOf: u, encoding: .utf8) else { return nil }
            return ["file": u.lastPathComponent, "text": t]
        }
    }
    func add(_ name: String, _ text: String) -> String? {
        let bad = CharacterSet(charactersIn: "/:\\").union(.controlCharacters)
        var n = name.components(separatedBy: bad).joined(separator: "-").trimmingCharacters(in: CharacterSet(charactersIn: ". "))
        if n.isEmpty { n = "Device" }
        try? fm.createDirectory(at: shelf, withIntermediateDirectories: true)
        var u = shelf.appendingPathComponent(n + ".dbdevice"), i = 2
        while fm.fileExists(atPath: u.path) { u = shelf.appendingPathComponent("\(n) \(i).dbdevice"); i += 1 }
        return (try? Data(text.utf8).write(to: u, options: .atomic)) == nil ? nil : u.lastPathComponent
    }
    func trash(_ file: String) -> Bool {
        guard !file.contains("/"), file.hasSuffix(".dbdevice") else { return false }
        return away(shelf.appendingPathComponent(file))
    }
}
