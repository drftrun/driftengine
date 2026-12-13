// A stand-in for WebKit: the part of it the iOS host uses, declared and doing nothing, so that
// `scripts/ios-check.mjs` can type-check the host away from a Mac. Each declaration is copied from Apple's
// documentation of it. What this cannot say is whether Apple's own has changed.
@_exported import UIKit

public protocol WKURLSchemeTask: AnyObject {
  var request: URLRequest { get }
  func didReceive(_ r: URLResponse)
  func didReceive(_ d: Data)
  func didFinish()
  func didFailWithError(_ e: Error)
}
public protocol WKURLSchemeHandler: AnyObject {
  func webView(_ webView: WKWebView, start task: WKURLSchemeTask)
  func webView(_ webView: WKWebView, stop task: WKURLSchemeTask)
}
public class WKScriptMessage: NSObject { public var body: Any { 0 } }
public protocol WKScriptMessageHandlerWithReply: AnyObject {
  func userContentController(
    _ c: WKUserContentController, didReceive message: WKScriptMessage,
    replyHandler: @escaping (Any?, String?) -> Void)
}
public class WKContentWorld: NSObject {
  public static var page: WKContentWorld { WKContentWorld() }
}
public enum WKUserScriptInjectionTime { case atDocumentStart, atDocumentEnd }
public class WKUserScript: NSObject {
  public init(source: String, injectionTime: WKUserScriptInjectionTime, forMainFrameOnly: Bool) {}
}
public class WKUserContentController: NSObject {
  public func addScriptMessageHandler(
    _ h: WKScriptMessageHandlerWithReply, contentWorld: WKContentWorld, name: String
  ) {}
  public func addUserScript(_ s: WKUserScript) {}
}
public struct WKAudiovisualMediaTypes: OptionSet {
  public let rawValue: UInt
  public init(rawValue: UInt) { self.rawValue = rawValue }
}
public class WKWebViewConfiguration: NSObject {
  public func setURLSchemeHandler(_ h: WKURLSchemeHandler?, forURLScheme: String) {}
  public var allowsInlineMediaPlayback = false
  public var mediaTypesRequiringUserActionForPlayback: WKAudiovisualMediaTypes = []
  public var userContentController = WKUserContentController()
}
public class WKNavigation: NSObject {}
public class WKWebView: UIView {
  public init(frame: CGRect, configuration: WKWebViewConfiguration) { super.init(frame: frame) }
  public weak var navigationDelegate: WKNavigationDelegate?
  public weak var uiDelegate: WKUIDelegate?
  public var scrollView: UIScrollView { UIScrollView(frame: .zero) }
  @discardableResult public func load(_ r: URLRequest) -> WKNavigation? { nil }
  public func evaluateJavaScript(_ s: String, completionHandler: ((Any?, Error?) -> Void)? = nil) {}
  public var isInspectable = false
}
public enum WKNavigationActionPolicy { case cancel, allow, download }
public class WKFrameInfo: NSObject {}
public class WKWindowFeatures: NSObject {}
public class WKSecurityOrigin: NSObject {
  public var `protocol`: String { "" }
  public var host: String { "" }
  public var port: Int { 0 }
}
public class WKNavigationAction: NSObject {
  public var request: URLRequest { fatalError() }
  public var shouldPerformDownload: Bool { false }
}
public enum WKMediaCaptureType: Int { case camera, microphone, cameraAndMicrophone }
public enum WKPermissionDecision: Int { case prompt, grant, deny }
public protocol WKNavigationDelegate: AnyObject {
  func webView(
    _ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
    decisionHandler: @escaping (WKNavigationActionPolicy) -> Void)
  func webView(
    _ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload)
  func webViewWebContentProcessDidTerminate(_ webView: WKWebView)
}
public protocol WKUIDelegate: AnyObject {
  func webView(
    _ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
    for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures
  ) -> WKWebView?
  func webView(
    _ webView: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin,
    initiatedByFrame frame: WKFrameInfo, type: WKMediaCaptureType,
    decisionHandler: @escaping (WKPermissionDecision) -> Void)
  func webView(
    _ webView: WKWebView, requestDeviceOrientationAndMotionPermissionFor origin: WKSecurityOrigin,
    initiatedByFrame frame: WKFrameInfo, decisionHandler: @escaping (WKPermissionDecision) -> Void)
  func webView(
    _ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String,
    initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void)
  func webView(
    _ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
    initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void)
  func webView(
    _ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String,
    defaultText: String?, initiatedByFrame frame: WKFrameInfo,
    completionHandler: @escaping (String?) -> Void)
}
public class WKDownload: NSObject { public weak var delegate: WKDownloadDelegate? }
public protocol WKDownloadDelegate: AnyObject {
  func download(
    _ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String,
    completionHandler: @escaping (URL?) -> Void)
  func downloadDidFinish(_ download: WKDownload)
  func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?)
}
