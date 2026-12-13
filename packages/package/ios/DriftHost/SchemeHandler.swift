import Foundation
import WebKit

/// Serves the game out of the app bundle over a scheme that is an origin.
///
/// **`file://` is not an origin**, and a game loaded from one fails to import its own modules —
/// which reads as a broken build rather than as a missing origin. A custom scheme handled here is
/// one, and it costs no listening socket inside a game.
///
/// **The host is `localhost`, and that is the whole of why this is a secure context.**
///
/// A custom scheme is *not* trustworthy to WebKit on its own. What rescues this one is the host:
/// W3C's "is origin potentially trustworthy" decides on the **host** before it considers any
/// scheme beyond https — step 4 returns trustworthy for a host in `127.0.0.0/8` or `::1/128`, and
/// step 5 for a host of `localhost`, and **neither step mentions the scheme**. So
/// `drift://localhost/…` is a secure context and `drift://app/…` is not, and the two differ by six
/// characters.
///
/// **Do not confuse this with the other well-known custom-scheme problem, which is real and is not
/// this one.** An `https://` page cannot fetch a subresource from a custom scheme — WebKit blocks
/// it as mixed content — and the workaround written up for that is `_registerURLSchemeAsSecure:`,
/// a private selector on `WKProcessPool` that risks a review rejection. That is a question about a
/// custom scheme used as a *subresource origin underneath an https document*. This is a question
/// about the *document's own* origin, and the answers are different. Nothing private is used here,
/// and nothing needs to be.
///
/// This is what Capacitor has shipped on iOS for years — `capacitor://localhost`, with their own
/// documentation recommending the hostname stay `localhost` precisely because it "allows the use of
/// Web APIs that would otherwise require a secure context". Millions of installed applications are
/// the evidence; no device here was needed to read it.
///
/// **So there is no loopback server**, which was the alternative this was going to cost: a
/// listening socket inside a game, a port that can be taken, and a permission prompt on some
/// platforms.
///
/// **The containment check is not optional.** A scheme handler that resolves a path and serves it
/// is a filesystem the page can walk, so every request is resolved and then checked to be inside
/// the bundle root — the same rule the desktop shell's `resolveWithinRoot` enforces.
final class SchemeHandler: NSObject, WKURLSchemeHandler {
    static let scheme = "drift"

    /// The reserved prefix the packager's own assets are served under.
    ///
    /// One host rather than two, unlike the desktop shell's `app` and `shell`: a second host would
    /// not be `localhost`, and would therefore not be a secure context. A path prefix costs
    /// nothing and keeps the whole application on the one origin that is trustworthy.
    static let shellPrefix = "/__drift/"

    private let root: URL
    private let shell: URL
    private let policy: String

    /// `cleartext` is `ios.cleartextTraffic`: whether a game may reach `http://` and `ws://`, which is
    /// the same answer the system is given in the Info.plist, so the page and it cannot disagree.
    init(root: URL, shell: URL, cleartext: Bool) {
        self.root = root.standardizedFileURL
        self.shell = shell.standardizedFileURL
        // The same policy the desktop shell serves: everything a game does is allowed and a script
        // from somewhere else is not.
        policy =
            "default-src 'self' drift: blob: data:; "
            + "script-src 'self' drift: blob: 'unsafe-inline' 'wasm-unsafe-eval'; "
            + "style-src 'self' drift: 'unsafe-inline'; "
            + "img-src 'self' drift: blob: data: https:; "
            + "media-src 'self' drift: blob: data: https:; "
            + "connect-src 'self' drift: blob: data: https: wss:" + (cleartext ? " http: ws:" : "")
    }

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url else {
            task.didFailWithError(URLError(.badURL))
            return
        }

        let path = url.path.isEmpty || url.path == "/" ? "/index.html" : url.path
        let shellAsset = path.hasPrefix(Self.shellPrefix)
        let base = shellAsset ? shell : root
        let relative = shellAsset ? String(path.dropFirst(Self.shellPrefix.count - 1)) : path
        let resolved = base.appendingPathComponent(relative).standardizedFileURL

        // A prefix check on the string alone accepts a sibling directory whose name starts with
        // the root's; the separator is what makes this a directory check.
        guard resolved.path == base.path || resolved.path.hasPrefix(base.path + "/") else {
            task.didFailWithError(URLError(.noPermissionsToReadFile))
            return
        }

        // Mapped rather than read: a model or a track is tens of megabytes, and this runs on the main
        // thread, where a page asking for ten of them at boot would hold up the first frame.
        guard let data = try? Data(contentsOf: resolved, options: .mappedIfSafe) else {
            task.didFailWithError(URLError(.fileDoesNotExist))
            return
        }

        var headers = [
            "Content-Type": Self.contentType(for: resolved.pathExtension.lowercased()),
            "Accept-Ranges": "bytes",
            "Content-Security-Policy": policy,
        ]
        var status = 200
        var body = data
        // **An `<audio>` or a `<video>` asks for a piece at a time on this platform and plays nothing
        // at all when it is answered with the whole**, without an error a page could read.
        if let asked = task.request.value(forHTTPHeaderField: "Range"),
           let range = Self.range(asked, of: data.count) {
            body = data.subdata(in: range)
            status = 206
            headers["Content-Range"] = "bytes \(range.lowerBound)-\(range.upperBound - 1)/\(data.count)"
        }
        headers["Content-Length"] = String(body.count)

        guard let response = HTTPURLResponse(
            url: url, statusCode: status, httpVersion: "HTTP/1.1", headerFields: headers)
        else {
            task.didFailWithError(URLError(.cannotParseResponse))
            return
        }
        task.didReceive(response)
        task.didReceive(body)
        task.didFinish()
    }

    /// The bytes a `Range` header asks for, or nil where it asks for what cannot be served in one
    /// piece, which is answered with the whole file as the standard allows.
    static func range(_ header: String, of count: Int) -> Range<Int>? {
        guard header.hasPrefix("bytes="), count > 0 else { return nil }
        let ends = header.dropFirst("bytes=".count)
            .split(separator: "-", maxSplits: 1, omittingEmptySubsequences: false)
        guard ends.count == 2 else { return nil }
        guard let first = Int(ends[0]) else {
            // `bytes=-500`: the last five hundred.
            guard ends[0].isEmpty, let last = Int(ends[1]), last > 0 else { return nil }
            return max(0, count - last)..<count
        }
        guard first >= 0, first < count else { return nil }
        if ends[1].isEmpty { return first..<count }
        guard let last = Int(ends[1]), last >= first else { return nil }
        return first..<min(last + 1, count)
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {
        // Nothing is held between start and finish, so there is nothing to cancel.
    }

    /// **A wrong type is a silent load failure**, not a wrong picture: a module served as anything
    /// but JavaScript is refused by the loader, and an SVG served as bytes renders as a broken
    /// image — which is exactly how the desktop shell's splash failed once.
    static func contentType(for ext: String) -> String {
        switch ext {
        case "html": return "text/html; charset=utf-8"
        case "js", "mjs": return "text/javascript; charset=utf-8"
        case "css": return "text/css; charset=utf-8"
        case "json", "map": return "application/json; charset=utf-8"
        case "txt": return "text/plain; charset=utf-8"
        case "wasm": return "application/wasm"
        case "svg": return "image/svg+xml"
        case "png": return "image/png"
        case "jpg", "jpeg": return "image/jpeg"
        case "webp": return "image/webp"
        case "avif": return "image/avif"
        case "gif": return "image/gif"
        case "ico": return "image/x-icon"
        case "woff2": return "font/woff2"
        case "woff": return "font/woff"
        case "ttf": return "font/ttf"
        case "otf": return "font/otf"
        case "gltf": return "model/gltf+json"
        case "glb": return "model/gltf-binary"
        case "ktx2": return "image/ktx2"
        case "mp4", "m4v": return "video/mp4"
        case "mov": return "video/quicktime"
        case "webm": return "video/webm"
        case "ogg", "opus": return "audio/ogg"
        case "m4a": return "audio/mp4"
        case "aac": return "audio/aac"
        case "mp3": return "audio/mpeg"
        case "wav": return "audio/wav"
        default: return "application/octet-stream"
        }
    }
}
