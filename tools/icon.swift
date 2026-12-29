// Draws the app icon from the logo: swift tools/icon.swift ui/assets/logo-dark.png shell/AppIcon.icns
import Cocoa
let source = NSImage(contentsOfFile: CommandLine.arguments[1])!.cgImage(forProposedRect: nil, context: nil, hints: nil)!
/// The logo has a dark rim around its lines. It would show when they are drawn stronger, so only what is bright is kept.
let logo: CGImage = {
    let w = source.width, h = source.height
    let c = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
    c.draw(source, in: CGRect(x: 0, y: 0, width: w, height: h))
    let d = c.data!.bindMemory(to: UInt8.self, capacity: w * h * 4)
    for i in stride(from: 0, to: w * h * 4, by: 4) {
        let m = max(d[i], d[i + 1]), yellow = Int(d[i]) - Int(d[i + 2]) > 60, a = CGFloat(m) / 255
        d[i] = m; d[i + 1] = yellow ? UInt8(188 * a) : m; d[i + 2] = yellow ? 0 : m; d[i + 3] = m
    }
    return c.makeImage()!
}()
let set = URL(fileURLWithPath: NSTemporaryDirectory()).appendingPathComponent("databand-\(UUID().uuidString).iconset")
try! FileManager.default.createDirectory(at: set, withIntermediateDirectories: true)
func draw(_ px: Int) -> Data {
    let c = CGContext(data: nil, width: px, height: px, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
    let u = CGFloat(px) / 1024
    c.scaleBy(x: u, y: u); c.interpolationQuality = .high
    // the plate of a Mac icon: 824 wide with a soft shadow
    let plate = CGPath(roundedRect: CGRect(x: 100, y: 100, width: 824, height: 824), cornerWidth: 186, cornerHeight: 186, transform: nil)
    c.saveGState(); c.setShadow(offset: CGSize(width: 0, height: -10 * u), blur: 22 * u, color: CGColor(gray: 0, alpha: 0.35))
    c.addPath(plate); c.setFillColor(CGColor(gray: 0.085, alpha: 1)); c.fillPath(); c.restoreGState()
    c.saveGState(); c.addPath(plate); c.clip()
    // the dotted paper of the workbench
    if px >= 128 {
        c.setFillColor(CGColor(gray: 0.24, alpha: 1))
        for x in stride(from: 124, to: 924, by: 36) { for y in stride(from: 124, to: 924, by: 36) { c.fillEllipse(in: CGRect(x: x - 3, y: y - 3, width: 6, height: 6)) } }
    }
    // small icons show the logo larger, and all of them draw its thin lines a little stronger
    let w: CGFloat = px <= 64 ? 800 : 730, h = w * CGFloat(logo.height) / CGFloat(logo.width)
    let box = CGRect(x: 512 - w / 2, y: 512 - h / 2 + 8, width: w, height: h)
    let fat: CGFloat = px <= 32 ? 9 : px <= 64 ? 6 : px <= 256 ? 3 : 1.6
    for k in 0..<8 { let a = CGFloat(k) * .pi / 4; c.draw(logo, in: box.offsetBy(dx: cos(a) * fat, dy: sin(a) * fat)) }
    c.draw(logo, in: box)
    c.restoreGState()
    c.addPath(plate); c.setStrokeColor(CGColor(gray: 1, alpha: 0.14)); c.setLineWidth(3); c.strokePath()
    return NSBitmapImageRep(cgImage: c.makeImage()!).representation(using: .png, properties: [:])!
}
for s in [16, 32, 128, 256, 512] {
    try! draw(s).write(to: set.appendingPathComponent("icon_\(s)x\(s).png"))
    try! draw(s * 2).write(to: set.appendingPathComponent("icon_\(s)x\(s)@2x.png"))
}
let p = Process(); p.executableURL = URL(fileURLWithPath: "/usr/bin/iconutil")
p.arguments = ["-c", "icns", set.path, "-o", CommandLine.arguments[2]]
try! p.run(); p.waitUntilExit(); try? FileManager.default.removeItem(at: set); exit(p.terminationStatus)
