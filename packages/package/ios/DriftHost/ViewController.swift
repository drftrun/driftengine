import UIKit
import WebKit

/// One view controller, one `WKWebView`, and nothing else.
///
/// **The renderer here is WebKit and there is no choice about that.** Apple requires it for
/// anything that browses the web, so a bundled Chromium is not an option on this platform — which
/// is also why the engine's WebGL2 baseline matters: what the device offers is what the game gets,
/// and the acceptance probe decides whether WebGPU is among it.
///
/// **The bridge is injected at document start**, before the game's own scripts, the same timing
/// the desktop preload and Android's document-start script have. Everything readable synchronously
/// goes in as a literal; see `HostBridge` for why that is not a shortcut but the only shape this
/// platform allows.
final class ViewController: UIViewController, WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate {
    private var web: WKWebView!
    private var bridge: HostBridge!

    /// Where each download under way is being written, until it is finished and offered.
    private var downloads: [ObjectIdentifier: URL] = [:]
    /// When the page's own process last died. See `webViewWebContentProcessDidTerminate`.
    private var lastDied: Date?

    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }
    /// The first swipe from an edge is the game's, and the second is the system's: a thumb dragged off
    /// the side of a stick would otherwise leave the game.
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { .all }

    override func viewDidLoad() {
        super.viewDidLoad()

        guard let root = Bundle.main.url(forResource: "www", withExtension: nil) else {
            assertionFailure("the game was not copied into the bundle; see ios.ts")
            return
        }
        let shell = Bundle.main.url(forResource: "shell", withExtension: nil) ?? root

        bridge = HostBridge(controller: self)

        let configuration = WKWebViewConfiguration()
        configuration.setURLSchemeHandler(
            SchemeHandler(root: root, shell: shell, cleartext: Self.says("DriftCleartextTraffic")),
            forURLScheme: SchemeHandler.scheme)
        // A game's own audio is not an autoplaying advert, and the engine's mixer starts on the
        // first input anyway — so the gesture requirement only ever delays the first sound.
        configuration.allowsInlineMediaPlayback = true
        configuration.mediaTypesRequiringUserActionForPlayback = []

        let content = configuration.userContentController
        content.addScriptMessageHandler(bridge, contentWorld: .page, name: HostBridge.name)
        content.addUserScript(WKUserScript(
            source: "globalThis.__driftHostState = \(bridge.stateJson());",
            injectionTime: .atDocumentStart,
            forMainFrameOnly: true
        ))
        if let shim = Bundle.main.url(forResource: "drift-shim", withExtension: "js"),
           let source = try? String(contentsOf: shim, encoding: .utf8) {
            content.addUserScript(WKUserScript(
                source: source, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        } else {
            // Loud rather than silent: the game runs and believes it is in a plain browser, which
            // is a defined state and a surprising one to debug from the outside.
            NSLog("[drift] the bridge shim is missing from the bundle; the game has no host")
        }

        web = WKWebView(frame: view.bounds, configuration: configuration)
        web.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        web.navigationDelegate = self
        web.uiDelegate = self
        // A game is not a document: rubber-banding at its edges reads as the whole screen coming
        // loose, and the scroll view is the only thing that does it.
        web.scrollView.bounces = false
        web.scrollView.isScrollEnabled = false
        // Under the notch and the home indicator, where a game draws and an article does not. The page
        // still reads their size, as `env(safe-area-inset-*)`.
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.isOpaque = false
        let background = Self.background()
        web.backgroundColor = background
        view.backgroundColor = background
        view.addSubview(web)
        // Safari on a Mac the phone is plugged into can open the page's inspector, where the manifest
        // says so. Before 16.4 a release build could not be, and there is nothing to ask.
        if #available(iOS 16.4, *) {
            web.isInspectable = Self.says("DriftInspectable")
        }
        keepAwake(false)

        load()
    }

    /// **`localhost`, not `app`.** The host is what makes this a secure context — see the note in
    /// `SchemeHandler` — and the camera, the wake lock and everything else gated on one follow from it.
    private func load() {
        guard let url = URL(string: "\(SchemeHandler.scheme)://localhost/index.html") else { return }
        web.load(URLRequest(url: url))
    }

    /// A yes or no of the manifest's, which the packager writes into the Info.plist.
    private static func says(_ key: String) -> Bool {
        Bundle.main.object(forInfoDictionaryKey: key) as? Bool ?? false
    }

    /// Keep the screen on for the page, or stop: the host's half of the Screen Wake Lock API.
    ///
    /// On by default whatever the page asks, since a game is watched rather than touched;
    /// `ios.keepScreenOn: false` leaves it to the page.
    func keepAwake(_ on: Bool) {
        UIApplication.shared.isIdleTimerDisabled = on || Self.says("DriftKeepScreenOn")
    }

    func pushFocus(_ focused: Bool) {
        web?.evaluateJavaScript("globalThis.__driftHostEvents?.focus(\(focused))")
    }

    /// Offer a file to the share sheet, and say whether it was shown.
    @discardableResult
    func share(file: URL) -> Bool {
        guard presentedViewController == nil else { return false }
        let sheet = UIActivityViewController(activityItems: [file], applicationActivities: nil)
        // An iPad presents this from a point rather than from the bottom, and one with no anchor
        // throws rather than appearing.
        sheet.popoverPresentationController?.sourceView = view
        sheet.popoverPresentationController?.sourceRect = CGRect(
            x: view.bounds.midX, y: view.bounds.midY, width: 0, height: 0)
        present(sheet, animated: true)
        return true
    }

    /// The colour the manifest gives the window before the game paints, black where it names none.
    private static func background() -> UIColor {
        guard let text = Bundle.main.object(forInfoDictionaryKey: "DriftBackground") as? String,
              text.hasPrefix("#"), let value = UInt32(text.dropFirst(), radix: 16) else { return .black }
        return UIColor(
            red: CGFloat((value >> 16) & 0xff) / 255,
            green: CGFloat((value >> 8) & 0xff) / 255,
            blue: CGFloat(value & 0xff) / 255,
            alpha: 1)
    }

    override func viewWillTransition(to size: CGSize, with coordinator: UIViewControllerTransitionCoordinator) {
        super.viewWillTransition(to: size, with: coordinator)
        // A rotation changes what the injected state says, and a bridge reading a stale object
        // would report the previous orientation for the rest of the session.
        coordinator.animate(alongsideTransition: nil) { [weak self] _ in
            guard let self else { return }
            self.web.evaluateJavaScript(
                "Object.assign(globalThis.__driftHostState ?? {}, \(self.bridge.stateJson()))")
        }
    }

    /// A link to the outside opens in Safari, never inside the game.
    ///
    /// The same rule the desktop shell follows: their browser has their session, their bookmarks
    /// and a way back, and an in-app view is a browser nobody is maintaining. Only `http`, `https`
    /// and `mailto` leave at all.
    func webView(
        _ webView: WKWebView,
        decidePolicyFor action: WKNavigationAction,
        decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
    ) {
        guard let url = action.request.url else {
            decisionHandler(.cancel)
            return
        }
        // **A link with a `download` attribute is what saving a clip is in a browser**, a `blob:` URL
        // most often, and cancelled like any other navigation it saves nothing and says nothing.
        if action.shouldPerformDownload,
           [SchemeHandler.scheme, "blob", "data"].contains(url.scheme ?? "") {
            decisionHandler(.download)
            return
        }
        if url.scheme == SchemeHandler.scheme {
            decisionHandler(.allow)
            return
        }
        if ["http", "https", "mailto"].contains(url.scheme ?? "") {
            UIApplication.shared.open(url)
        }
        decisionHandler(.cancel)
    }

    /// `target="_blank"` arrives here rather than as a navigation, and goes the same way out.
    func webView(
        _ webView: WKWebView,
        createWebViewWith configuration: WKWebViewConfiguration,
        for action: WKNavigationAction,
        windowFeatures: WKWindowFeatures
    ) -> WKWebView? {
        if let url = action.request.url, ["http", "https", "mailto"].contains(url.scheme ?? "") {
            UIApplication.shared.open(url)
        }
        return nil
    }

    // MARK: what a page asks the player for

    /// The camera and the microphone, asked of the player when the page asks.
    ///
    /// **Granted here so that they are asked once.** Left alone, WebKit asks whether `localhost` may use
    /// the camera after the system has asked whether the game may, which is one question too many and
    /// names a host nobody has heard of. The system's own question is still asked, in the manifest's
    /// words, and a build that gave none is refused, as an Android one that declares none is.
    func webView(
        _ webView: WKWebView,
        requestMediaCapturePermissionFor origin: WKSecurityOrigin,
        initiatedByFrame frame: WKFrameInfo,
        type: WKMediaCaptureType,
        decisionHandler: @escaping (WKPermissionDecision) -> Void
    ) {
        let needed: [String]
        switch type {
        case .camera: needed = ["NSCameraUsageDescription"]
        case .microphone: needed = ["NSMicrophoneUsageDescription"]
        default: needed = ["NSCameraUsageDescription", "NSMicrophoneUsageDescription"]
        }
        let declared = needed.allSatisfy { Bundle.main.object(forInfoDictionaryKey: $0) != nil }
        decisionHandler(declared && Self.isGame(origin) ? .grant : .deny)
    }

    /// The gyroscope, which the system does not ask about and WebKit does. A game that steers by
    /// tilting calls `DeviceMotionEvent.requestPermission()` from a tap, as Safari has it, and goes on.
    func webView(
        _ webView: WKWebView,
        requestDeviceOrientationAndMotionPermissionFor origin: WKSecurityOrigin,
        initiatedByFrame frame: WKFrameInfo,
        decisionHandler: @escaping (WKPermissionDecision) -> Void
    ) {
        decisionHandler(Self.isGame(origin) ? .grant : .deny)
    }

    private static func isGame(_ origin: WKSecurityOrigin) -> Bool {
        origin.`protocol` == SchemeHandler.scheme && origin.host == "localhost"
    }

    // MARK: downloads

    func webView(
        _ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload
    ) {
        download.delegate = self
    }

    func download(
        _ download: WKDownload,
        decideDestinationUsing response: URLResponse,
        suggestedFilename: String,
        completionHandler: @escaping (URL?) -> Void
    ) {
        let safe = suggestedFilename.replacingOccurrences(of: "/", with: "_")
        let url = FileManager.default.temporaryDirectory.appendingPathComponent(safe)
        // A download refuses to write over a file, and the same clip is saved twice by anybody.
        try? FileManager.default.removeItem(at: url)
        downloads[ObjectIdentifier(download)] = url
        completionHandler(url)
    }

    func downloadDidFinish(_ download: WKDownload) {
        guard let url = downloads.removeValue(forKey: ObjectIdentifier(download)) else { return }
        share(file: url)
    }

    func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) {
        downloads.removeValue(forKey: ObjectIdentifier(download))
        NSLog("[drift] a download failed: \(error.localizedDescription)")
    }

    // MARK: the page's process, and its dialogs

    /// **iOS ends a page's process when memory runs short, and leaves the view standing empty**: a
    /// black screen that answers nothing, until the player gives up. The game is started again instead,
    /// and its saves are in the host, so what is lost is what a relaunch loses. Twice in ten seconds is
    /// a game that does not fit, and starting it a third time would only be a loop.
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        let now = Date()
        defer { lastDied = now }
        if let lastDied, now.timeIntervalSince(lastDied) < 10 {
            NSLog("[drift] the page's process ended twice in ten seconds; not starting it again")
            return
        }
        keepAwake(false)
        load()
    }

    /// `alert`, `confirm` and `prompt`. Without these a `confirm` answers no without being shown, so a
    /// save nobody can delete is how it is found. Each must be answered exactly once, or WebKit stops
    /// the application.
    func webView(
        _ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String,
        initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void
    ) {
        ask(message, answers: [("OK", .default, { _ in completionHandler() })])
            ?? completionHandler()
    }

    func webView(
        _ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
        initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void
    ) {
        ask(message, answers: [
            ("Cancel", .cancel, { _ in completionHandler(false) }),
            ("OK", .default, { _ in completionHandler(true) }),
        ]) ?? completionHandler(false)
    }

    func webView(
        _ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String,
        defaultText: String?, initiatedByFrame frame: WKFrameInfo,
        completionHandler: @escaping (String?) -> Void
    ) {
        ask(prompt, field: defaultText ?? "", answers: [
            ("Cancel", .cancel, { _ in completionHandler(nil) }),
            ("OK", .default, { completionHandler($0 ?? "") }),
        ]) ?? completionHandler(nil)
    }

    /// Show a dialog, or answer nil where something is already shown over the game and it cannot be.
    private func ask(
        _ message: String, field: String? = nil,
        answers: [(String, UIAlertAction.Style, (String?) -> Void)]
    ) -> Void? {
        guard presentedViewController == nil else { return nil }
        let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        if let field {
            alert.addTextField { $0.text = field }
        }
        for (title, style, answer) in answers {
            alert.addAction(UIAlertAction(title: title, style: style) { [weak alert] _ in
                answer(alert?.textFields?.first?.text)
            })
        }
        present(alert, animated: true)
        return ()
    }
}
