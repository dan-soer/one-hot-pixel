// Film clips: single frames out of them as plain pixels, and new clips made of plain pixels. Sound is left out.
import Accelerate
import AVFoundation
import CoreVideo

/// An opened clip. Its frames are counted at an even pace, also if the camera recorded unevenly
final class Film {
    let asset: AVURLAsset, track: AVAssetTrack, turn: CGAffineTransform, box: CGRect
    let step: CMTime, frames: Int, length: CMTime
    var info: [String: Any] { ["w": Int(box.width), "h": Int(box.height), "fps": 1 / step.seconds, "step": [Int(step.value), Int(step.timescale)], "frames": frames] }

    init?(_ url: URL) async {
        asset = AVURLAsset(url: url, options: [AVURLAssetPreferPreciseDurationAndTimingKey: true])
        guard let t = try? await asset.loadTracks(withMediaType: .video).first,
              let (size, turn, rate, range) = try? await t.load(.naturalSize, .preferredTransform, .nominalFrameRate, .timeRange),
              range.duration.seconds > 0, size.width >= 8, size.height >= 8 else { return nil }
        track = t; self.turn = turn
        box = CGRect(origin: .zero, size: size).applying(turn).integral
        length = range.end
        // the usual rates exactly, everything else as it is. More than 60 frames a second are thinned out
        let usual: [(Int64, Int32)] = [(1001, 24000), (1, 24), (1, 25), (1001, 30000), (1, 30), (1, 50), (1001, 60000), (1, 60)]
        let r = Double(rate > 0 ? min(rate, 60) : 30), near = usual.min { abs(Double($0.1) / Double($0.0) - r) < abs(Double($1.1) / Double($1.0) - r) }!
        step = abs(Double(near.1) / Double(near.0) - r) / r < 0.01 ? CMTime(value: near.0, timescale: near.1) : CMTime(value: 1000, timescale: Int32((r * 1000).rounded()))
        frames = max(1, Int((length.seconds / step.seconds + 0.01).rounded(.down)))
    }
    func time(_ f: Int) -> CMTime { CMTime(value: Int64(f) * step.value, timescale: step.timescale) }

    /// Where one scene ends and the next begins: a frame much more different from the one before than its neighbours are
    func cuts() -> [Int] {
        let r = FilmReader(self, 32, 18); var last: Data?, d: [Double] = [0]
        for f in 0..<frames {
            guard let p = r.frame(f) else { break }
            if let l = last { d.append(Double(zip(l, p).reduce(0) { $0 + abs(Int($1.0) - Int($1.1)) }) / Double(p.count)) }
            last = p
        }
        return d.indices.filter { i in i > 0 && d[i] > 16 && d[i] > 2.5 * max(i > 1 ? d[i - 1] : 0, i + 1 < d.count ? d[i + 1] : 0) }
    }
}

/// Reads the frames of a clip in one size. Going on from the last one is quick, jumping takes a moment
final class FilmReader {
    private let film: Film, w: Int, h: Int, lock = NSLock()
    private var reader: AVAssetReader?, out: AVAssetReaderOutput?, last: (f: Int, data: Data)?, ended = false
    init(_ film: Film, _ w: Int, _ h: Int) { self.film = film; self.w = w; self.h = h }
    deinit { reader?.cancelReading() }

    private func start(_ f: Int) {
        stop()
        let c = AVMutableVideoComposition(), i = AVMutableVideoCompositionInstruction(), l = AVMutableVideoCompositionLayerInstruction(assetTrack: film.track)
        // at full size nothing is resampled, a few pixels at the edge may fall away
        let b = film.box, dx = b.width - CGFloat(w), dy = b.height - CGFloat(h), full = dx >= 0 && dy >= 0 && dx < 16 && dy < 16
        let t = film.turn.concatenating(CGAffineTransform(translationX: -b.minX, y: -b.minY))
        l.setTransform(t.concatenating(full ? CGAffineTransform(translationX: -(dx / 2).rounded(.down), y: -(dy / 2).rounded(.down)) : CGAffineTransform(scaleX: CGFloat(w) / b.width, y: CGFloat(h) / b.height)), at: .zero)
        i.timeRange = CMTimeRange(start: .zero, duration: CMTimeMaximum(film.length, film.time(film.frames))); i.layerInstructions = [l]
        c.instructions = [i]; c.renderSize = CGSize(width: w, height: h); c.frameDuration = film.step
        c.colorPrimaries = AVVideoColorPrimaries_ITU_R_709_2; c.colorTransferFunction = AVVideoTransferFunction_ITU_R_709_2; c.colorYCbCrMatrix = AVVideoYCbCrMatrix_ITU_R_709_2
        let o = AVAssetReaderVideoCompositionOutput(videoTracks: [film.track], videoSettings: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA])
        o.videoComposition = c; o.alwaysCopiesSampleData = false
        guard let r = try? AVAssetReader(asset: film.asset), r.canAdd(o) else { return }
        r.add(o); r.timeRange = CMTimeRange(start: film.time(f), end: .positiveInfinity)
        if r.startReading() { reader = r; out = o }
    }
    /// red, green, blue, row by row. A clip that ends early repeats its last frame
    func frame(_ f: Int) -> Data? {
        lock.lock(); defer { lock.unlock() }
        if let l = last, l.f == f || ended && f > l.f { return l.data }
        if reader == nil || last.map({ f < $0.f || f > $0.f + 40 }) ?? true { start(f) }
        if let d = read(f) { return d }
        // reading broke off, which is not the end of the clip. A second try, then it is an error
        if broken { start(f); if let d = read(f) { return d } }
        if broken, f < film.frames - 12 { stop(); return nil }
        if last == nil, f > 0 { let k = f; for back in [1, 3, 12] where last == nil { start(max(0, k - back)); while let s = next() { if let p = CMSampleBufferGetImageBuffer(s), let d = pixels(p) { last = (k, d) } } } }
        ended = last != nil
        return last?.data
    }
    private var broken: Bool { reader.map { $0.status == .failed || $0.status == .cancelled } ?? true }
    private func stop() { reader?.cancelReading(); reader = nil; out = nil; last = nil; ended = false }
    /// The next frame of the clip. On a damaged place the Mac can wait for ever, so after a while the reading is given up
    private func next() -> CMSampleBuffer? {
        guard let r = reader, let o = out else { return nil }
        let late = DispatchWorkItem { r.cancelReading() }
        DispatchQueue.global(qos: .userInitiated).asyncAfter(deadline: .now() + FilmReader.patience, execute: late)
        defer { late.cancel() }
        return o.copyNextSampleBuffer()
    }
    static var patience = 8.0
    /// goes on until this frame is there
    private func read(_ f: Int) -> Data? {
        while let s = next() {
            guard let p = CMSampleBufferGetImageBuffer(s) else { continue }
            let at = Int((CMSampleBufferGetPresentationTimeStamp(s).seconds / film.step.seconds).rounded())
            if at < f - 1 { continue }
            if let d = pixels(p) { last = (at, d) }
            if at >= f { return last?.data }
        }
        return nil
    }
    private func pixels(_ p: CVPixelBuffer) -> Data? {
        CVPixelBufferLockBaseAddress(p, .readOnly); defer { CVPixelBufferUnlockBaseAddress(p, .readOnly) }
        guard let a = CVPixelBufferGetBaseAddress(p), CVPixelBufferGetWidth(p) >= w, CVPixelBufferGetHeight(p) >= h else { return nil }
        var from = vImage_Buffer(data: a, height: UInt(h), width: UInt(w), rowBytes: CVPixelBufferGetBytesPerRow(p)), d = Data(count: w * h * 3)
        let ok = d.withUnsafeMutableBytes { b -> Bool in
            var to = vImage_Buffer(data: b.baseAddress!, height: UInt(h), width: UInt(w), rowBytes: w * 3)
            return vImageConvert_BGRA8888toRGB888(&from, &to, UInt32(kvImageNoFlags)) == kvImageNoError
        }
        return ok ? d : nil
    }
}

/// A clip that is being written. It grows beside its place and only takes it when it is complete
final class Movie {
    private let target: URL, dir: URL, file: URL, w: Int, h: Int, step: CMTime, alpha: Bool
    private let writer: AVAssetWriter, input: AVAssetWriterInput, frames: AVAssetWriterInputPixelBufferAdaptor
    private var n: Int64 = 0, last: CVPixelBuffer?

    init(_ target: URL, _ w: Int, _ h: Int, _ step: CMTime, proRes: Bool, alpha: Bool) throws {
        self.alpha = alpha; self.target = target; self.w = w; self.h = h; self.step = step
        dir = try FileManager.default.url(for: .itemReplacementDirectory, in: .userDomainMask, appropriateFor: target, create: true)
        file = dir.appendingPathComponent(target.lastPathComponent)
        // films have even measures, an odd row or column falls away
        let W = w & ~1, H = h & ~1
        var s: [String: Any] = [AVVideoCodecKey: alpha ? AVVideoCodecType.proRes4444 : proRes ? .proRes422 : .h264, AVVideoWidthKey: W, AVVideoHeightKey: H,
            AVVideoColorPropertiesKey: [AVVideoColorPrimariesKey: AVVideoColorPrimaries_ITU_R_709_2, AVVideoTransferFunctionKey: AVVideoTransferFunction_ITU_R_709_2, AVVideoYCbCrMatrixKey: AVVideoYCbCrMatrix_ITU_R_709_2]]
        // broken pictures are full of hard edges and noise, so they get far more room than usual
        if !proRes { s[AVVideoCompressionPropertiesKey] = [AVVideoAverageBitRateKey: Int(min(2e8, max(4e6, Double(W * H) / step.seconds * 0.35))), AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel] }
        writer = try AVAssetWriter(outputURL: file, fileType: proRes ? .mov : .mp4)
        input = AVAssetWriterInput(mediaType: .video, outputSettings: s)
        input.expectsMediaDataInRealTime = false
        input.mediaTimeScale = step.timescale
        frames = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input, sourcePixelBufferAttributes: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA, kCVPixelBufferWidthKey as String: W, kCVPixelBufferHeightKey as String: H, kCVPixelBufferIOSurfacePropertiesKey as String: [:] as [String: Any]])
        guard writer.canAdd(input) else { throw CocoaError(.fileWriteUnknown) }
        writer.add(input)
        guard writer.startWriting() else { throw writer.error ?? CocoaError(.fileWriteUnknown) }
        writer.startSession(atSourceTime: .zero)
    }
    /// no bytes: the frame before stays
    func add(_ d: Data) throws {
        if !d.isEmpty {
            guard d.count == w * h * (alpha ? 4 : 3), let pool = frames.pixelBufferPool else { throw writer.error ?? CocoaError(.fileWriteUnknown) }
            var made: CVPixelBuffer?
            CVPixelBufferPoolCreatePixelBuffer(nil, pool, &made)
            guard let p = made else { throw CocoaError(.fileWriteUnknown) }
            CVPixelBufferLockBaseAddress(p, []); defer { CVPixelBufferUnlockBaseAddress(p, []) }
            d.withUnsafeBytes { b in
                var from = vImage_Buffer(data: UnsafeMutableRawPointer(mutating: b.baseAddress!), height: UInt(h & ~1), width: UInt(w & ~1), rowBytes: w * (alpha ? 4 : 3))
                var to = vImage_Buffer(data: CVPixelBufferGetBaseAddress(p)!, height: UInt(h & ~1), width: UInt(w & ~1), rowBytes: CVPixelBufferGetBytesPerRow(p))
                // what is transparent is black as well, so it makes no difference whether alpha is multiplied in
                if alpha { _ = vImagePermuteChannels_ARGB8888(&from, &to, [2, 1, 0, 3], UInt32(kvImageNoFlags)) }
                else { _ = vImageConvert_RGB888toBGRA8888(&from, nil, 255, &to, false, UInt32(kvImageNoFlags)) }
            }
            last = p
        }
        guard let p = last else { throw CocoaError(.fileWriteUnknown) }
        while !input.isReadyForMoreMediaData { if writer.status != .writing { throw writer.error ?? CocoaError(.fileWriteUnknown) }; usleep(2000) }
        guard frames.append(p, withPresentationTime: CMTime(value: n * step.value, timescale: step.timescale)) else { throw writer.error ?? CocoaError(.fileWriteUnknown) }
        n += 1
    }
    func finish(_ keep: Bool, _ done: @escaping (String?) -> Void) {
        guard keep, n > 0 else { writer.cancelWriting(); try? FileManager.default.removeItem(at: dir); done(nil); return }
        input.markAsFinished()
        writer.endSession(atSourceTime: CMTime(value: n * step.value, timescale: step.timescale))
        writer.finishWriting { [self] in
            var why: String?
            do {
                if writer.status != .completed { throw writer.error ?? CocoaError(.fileWriteUnknown) }
                if FileManager.default.fileExists(atPath: target.path) { _ = try FileManager.default.replaceItemAt(target, withItemAt: file) }
                else { try FileManager.default.moveItem(at: file, to: target) }
            } catch { why = error.localizedDescription }
            try? FileManager.default.removeItem(at: dir)
            DispatchQueue.main.async { done(why) }
        }
    }
}
