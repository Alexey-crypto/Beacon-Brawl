// Makes a silent MP4 film (H.264) out of the pictures 0000.jpg, 0001.jpg, ...
// Started by record.py:  swift film.swift <folder> <pictures> <pictures per second> <film.mp4>
import AVFoundation
import AppKit

let a = CommandLine.arguments, folder = URL(fileURLWithPath: a[1]), count = Int(a[2])!, fps = Int32(a[3])!, film = URL(fileURLWithPath: a[4])
let W = 1280, H = 720
try? FileManager.default.removeItem(at: film)
let writer = try AVAssetWriter(outputURL: film, fileType: .mp4)
let input = AVAssetWriterInput(mediaType: .video, outputSettings: [
    AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: W, AVVideoHeightKey: H,
    AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: 9_000_000]])
let pixels = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input, sourcePixelBufferAttributes: [
    kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32ARGB, kCVPixelBufferWidthKey as String: W, kCVPixelBufferHeightKey as String: H])
writer.add(input)
guard writer.startWriting() else { fatalError("The film could not be started: \(String(describing: writer.error))") }
writer.startSession(atSourceTime: .zero)
for i in 0..<count {
    autoreleasepool {
        let file = folder.appendingPathComponent(String(format: "%04d.jpg", i))
        guard let picture = NSImage(contentsOf: file)?.cgImage(forProposedRect: nil, context: nil, hints: nil) else { fatalError("Missing picture: \(file.path)") }
        while !input.isReadyForMoreMediaData { Thread.sleep(forTimeInterval: 0.005) }
        var buffer: CVPixelBuffer?
        CVPixelBufferPoolCreatePixelBuffer(nil, pixels.pixelBufferPool!, &buffer)
        CVPixelBufferLockBaseAddress(buffer!, [])
        let g = CGContext(data: CVPixelBufferGetBaseAddress(buffer!), width: W, height: H, bitsPerComponent: 8, bytesPerRow: CVPixelBufferGetBytesPerRow(buffer!),
                          space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.noneSkipFirst.rawValue)!
        g.draw(picture, in: CGRect(x: 0, y: 0, width: W, height: H))
        CVPixelBufferUnlockBaseAddress(buffer!, [])
        pixels.append(buffer!, withPresentationTime: CMTime(value: CMTimeValue(i), timescale: fps))
    }
}
input.markAsFinished()
let done = DispatchSemaphore(value: 0)
writer.finishWriting { done.signal() }
done.wait()
if writer.status != .completed { fatalError("The film could not be saved: \(String(describing: writer.error))") }
