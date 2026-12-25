import Vision
import CoreImage
import Foundation
let ctx = CIContext()
let gray = CGColorSpace(name: CGColorSpace.linearGray)!
for i in 0..<(CommandLine.arguments.count - 1) {
  let path = CommandLine.arguments[i + 1]
  autoreleasepool {
    let h = VNImageRequestHandler(url: URL(fileURLWithPath: path))
    let r = VNGeneratePersonSegmentationRequest(); r.qualityLevel = .accurate; r.outputPixelFormat = kCVPixelFormatType_OneComponent8
    let q = VNGeneratePersonInstanceMaskRequest()
    do { try h.perform([r, q]) } catch { print("err", path, error) }
    if let b = r.results?.first?.pixelBuffer { try? ctx.writePNGRepresentation(of: CIImage(cvPixelBuffer: b), to: URL(fileURLWithPath: path + ".seg.png"), format: .L8, colorSpace: gray) }
    if let o = q.results?.first {
      for k in o.allInstances { if let m = try? o.generateScaledMaskForImage(forInstances: IndexSet(integer: k), from: h) {
        try? ctx.writePNGRepresentation(of: CIImage(cvPixelBuffer: m), to: URL(fileURLWithPath: path + ".p\(k).png"), format: .L8, colorSpace: gray) } }
    }
  }
}
