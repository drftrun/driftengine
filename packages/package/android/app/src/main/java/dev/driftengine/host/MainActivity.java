package dev.driftengine.host;

import android.Manifest;
import android.app.Activity;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.util.Log;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.widget.Toast;
import android.os.Message;
import android.security.NetworkSecurityPolicy;
import android.webkit.GeolocationPermissions;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.URLUtil;

import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;

/**
 * One activity, one WebView, and nothing else.
 *
 * <p><b>The game is served from an https origin, not from file://.</b> ES modules, {@code fetch}
 * and workers all need an origin and {@code file://} is not one — a game loaded that way fails to
 * import its own modules, which reads as a broken build rather than as a missing origin.
 * {@link WebViewAssetLoader} maps {@code https://appassets.androidplatform.net/assets/} onto the
 * APK's assets, and an https origin is a secure context by definition, so
 * {@code crossOriginIsolated} and the APIs that depend on it are available without a loopback
 * server listening inside a game.
 *
 * <p><b>The bridge is injected before the game's own scripts run.</b> That is what
 * {@code addDocumentStartJavaScript} is for, and it is the mobile equivalent of the desktop
 * shell's preload. Where the WebView is too old to support it the game still runs — it simply
 * finds no bridge and uses the browser implementations of every capability, which is the same
 * thing it does in a tab.
 *
 * <p>Written in Java rather than Kotlin deliberately: the host is two files of glue, it needs no
 * language feature Kotlin has, and dropping the Kotlin plugin removes a toolchain download from
 * every machine that ever builds this.
 */
public final class MainActivity extends Activity {
  private static final String TAG = "drift";
  private static final String ORIGIN = "https://appassets.androidplatform.net";

  /*
   * In a directory of its own, because the game's own files sit at the asset root: a shim called
   * `drift-shim.js` there would be one filename away from being overwritten by a game that has one.
   */
  private static final String SHIM_ASSET = "drift-host/shim.js";

  /** How long a first back press counts for. Two seconds is the convention and it feels right. */
  private static final long DOUBLE_BACK_MS = 2000L;

  private WebView web;
  private HostBridge bridge;
  private long lastBackAt = 0L;

  /** Whether the build keeps the screen on, and whether the page is asking for it now. */
  private boolean screenAlwaysOn = true;
  private boolean screenWanted = false;

  /** What to do with the player's answers, one entry a question, its request code its position. */
  private final List<Runnable> asked = new ArrayList<>();

  @Override
  protected void onCreate(Bundle state) {
    super.onCreate(state);

    /*
     * **Mounted at the root, not at a subdirectory, and that is not a detail.** A web build
     * references its own files absolutely — `/assets/index-abc.js` is what every Vite build emits
     * — so a game served from `/assets/www/` has every one of those resolve to nothing: the HTML
     * loads, the CSS and the script do not, and the page appears as unstyled text with no console
     * open to say why. Measured on a real device before it was fixed.
     */
    WebViewAssetLoader loader =
        new WebViewAssetLoader.Builder()
            .addPathHandler("/", new WebViewAssetLoader.AssetsPathHandler(this))
            .build();

    /* Before the first WebView, which is when it is read. See `android.inspectable`. */
    WebView.setWebContentsDebuggingEnabled(getResources().getBoolean(R.bool.drift_inspectable));
    web = new WebView(this);
    /* White otherwise, over a window that is not, for as long as the page takes to paint. */
    web.setBackgroundColor(getColor(R.color.drift_background));
    web.getSettings().setJavaScriptEnabled(true);
    web.getSettings().setDomStorageEnabled(true);
    /* A game's own audio is not an autoplaying advert, and the engine's mixer starts on the first
       input anyway — so the gesture requirement only ever delays the first sound by one tap. */
    web.getSettings().setMediaPlaybackRequiresUserGesture(false);
    /* Without this a `target="_blank"` link does nothing at all — no navigation, no window, no
       error — which is indistinguishable from a broken link. With it, the request arrives at
       onCreateWindow below and is sent to the person's browser. */
    web.getSettings().setSupportMultipleWindows(true);
    /*
     * **Mixed content follows the manifest's cleartext policy, read back from the platform.**
     *
     * The game is served from an https origin (see the class comment), so it is a secure context,
     * and a WebView defaults to MIXED_CONTENT_NEVER_ALLOW — stricter than a browser tab, which
     * permits an insecure WebSocket from a secure page with a deprecation warning. A relay on a
     * LAN cannot hold a certificate, so a game that wants one asks for
     * `"android": { "cleartextTraffic": true }` and gets `usesCleartextTraffic="true"` in its
     * manifest. Without this line that flag would be half a permission: Android would allow the
     * socket and the renderer would still refuse it, which is the kind of disagreement nobody can
     * debug from either side.
     *
     * **Read from NetworkSecurityPolicy rather than passed in as a build property**, so there is
     * one source of truth. The policy reflects `usesCleartextTraffic` and any network security
     * config a consumer adds later, so the two cannot drift apart and a scoped config keeps
     * working without this file learning about it.
     *
     * A build that asks for nothing keeps NEVER_ALLOW, which is exactly what it had before.
     */
    if (NetworkSecurityPolicy.getInstance().isCleartextTrafficPermitted()) {
      web.getSettings().setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
    }
    web.getSettings().setGeolocationEnabled(
        declares(Manifest.permission.ACCESS_FINE_LOCATION)
            || declares(Manifest.permission.ACCESS_COARSE_LOCATION));
    web.setWebViewClient(new LocalContentClient(loader, this));
    web.setWebChromeClient(new ExternalWindowClient(this));
    /*
     * **A WebView with no download listener drops a download silently**, and that is what a clip
     * export is: `offerClip` ends in an anchor with a `download` attribute pointing at a blob URL,
     * which every browser understands and this does not. The player taps save and nothing happens
     * at all — no dialog, no file, no error. Caught here and completed by the page, which is the
     * only thing that can read its own blob.
     */
    web.setDownloadListener(
        (url, userAgent, contentDisposition, mimeType, contentLength) ->
            startDownload(url, contentDisposition, mimeType));

    bridge = new HostBridge(this, web);
    web.addJavascriptInterface(bridge, "__driftHostNative");

    if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
      String shim = readAsset(SHIM_ASSET);
      if (shim != null) {
        WebViewCompat.addDocumentStartJavaScript(web, shim, Collections.singleton(ORIGIN));
      }
    } else {
      /* Loud rather than silent: the game will run and will believe it is in a plain browser,
         which is a defined state and a surprising one to debug from the outside. */
      Log.w(TAG, "this WebView cannot run a document-start script; the host bridge is absent");
    }

    setContentView(web);
    /* On by default: a game is watched rather than read, and a player holding a controller touches
       nothing for minutes at a time. `android.keepScreenOn: false` leaves it to the page. */
    screenAlwaysOn = getResources().getBoolean(R.bool.drift_keep_screen_on);
    applyScreen();
    applyImmersive(true);

    web.loadUrl(ORIGIN + "/index.html");
  }

  /**
   * Hide or show the system bars. Immersive is the state a game starts in.
   *
   * <p>Not called {@code setImmersive}: {@link Activity} already has one, with a different meaning
   * and a wider visibility, and overriding it by accident is a compile error at best.
   */
  void applyImmersive(boolean on) {
    Window window = getWindow();
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      window.setDecorFitsSystemWindows(!on);
      WindowInsetsController controller = window.getInsetsController();
      if (controller != null) {
        if (on) {
          controller.hide(WindowInsets.Type.systemBars());
          controller.setSystemBarsBehavior(
              WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        } else {
          controller.show(WindowInsets.Type.systemBars());
        }
      }
      return;
    }
    /* API 26 to 29. Deprecated on newer releases and the only thing that works on these. */
    int flags =
        View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_FULLSCREEN
            | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY;
    window.getDecorView().setSystemUiVisibility(on ? flags : View.SYSTEM_UI_FLAG_VISIBLE);
  }

  /** Keep the screen on for the page, or stop: the host's half of the Screen Wake Lock API. */
  void keepAwake(boolean on) {
    screenWanted = on;
    applyScreen();
  }

  private void applyScreen() {
    if (screenAlwaysOn || screenWanted) {
      getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    } else {
      getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }
  }

  /**
   * Whether the manifest asks for a permission.
   *
   * <p><b>Read back from the installed package rather than passed in</b>, as the cleartext policy
   * is and for its reason: the manifest is the one place a build says what it may ask for.
   */
  private boolean declares(String permission) {
    try {
      PackageInfo info =
          getPackageManager().getPackageInfo(getPackageName(), PackageManager.GET_PERMISSIONS);
      return info.requestedPermissions != null
          && Arrays.asList(info.requestedPermissions).contains(permission);
    } catch (PackageManager.NameNotFoundException impossible) {
      return false;
    }
  }

  private boolean granted(String permission) {
    return checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED;
  }

  /**
   * Ask the player for whichever of these the manifest declares and they have not given, then carry on.
   *
   * <p><b>When the page asks and not when the app starts</b>, so the question comes with its reason
   * on screen. `then` runs either way and looks at what was granted: a player who said no, and a
   * permission nobody declared, are the same answer to the page.
   */
  void askFor(List<String> permissions, Runnable then) {
    List<String> wanted = new ArrayList<>();
    for (String permission : permissions) {
      if (declares(permission) && !granted(permission)) wanted.add(permission);
    }
    if (wanted.isEmpty()) {
      then.run();
      return;
    }
    asked.add(then);
    requestPermissions(wanted.toArray(new String[0]), asked.size() - 1);
  }

  @Override
  public void onRequestPermissionsResult(int code, String[] permissions, int[] results) {
    super.onRequestPermissionsResult(code, permissions, results);
    if (code < 0 || code >= asked.size()) return;
    Runnable then = asked.get(code);
    if (then == null) return;
    asked.set(code, null);
    then.run();
  }

  @Override
  protected void onResume() {
    super.onResume();
    if (web != null) web.onResume();
    pushFocus(true);
  }

  @Override
  protected void onPause() {
    /* Told on the way out rather than the way back, so a game can pause its simulation and mute
       its mixer while the person is somewhere else. */
    pushFocus(false);
    /* Its animations, and its GPS: left running, a page that watches the position goes on reading
       it from inside a pocket. Its own timers and sockets are not touched. */
    if (web != null) web.onPause();
    super.onPause();
  }

  /**
   * Back is offered to the game before it is allowed to close anything.
   *
   * <p><b>Closing outright is how a run is lost by a thumb.</b> There is no window manager on this
   * platform asking whether you meant it, and a game does not get a chance to save. So the gesture
   * goes to the page first — {@code back()} in the shim answers a registered quit handler, or
   * failing that turns it into the Escape key a pause menu is almost always bound to — and only
   * when the page says it did nothing does the host consider closing.
   *
   * <p><b>And then it asks twice.</b> Two presses inside two seconds, with a line on screen
   * between them: the convention every Android game uses, because the alternative is a single
   * gesture that ends a session with no way back.
   *
   * <p>It walks no history. In a single-page game that history is the game's own routing, and
   * stepping back through it is never what the gesture meant.
   */
  @Override
  public void onBackPressed() {
    if (web == null) {
      finish();
      return;
    }
    web.evaluateJavascript(
        "String(Boolean(globalThis.__driftHostEvents && globalThis.__driftHostEvents.back()))",
        value -> {
          if ("\"true\"".equals(value) || "true".equals(value)) return;
          confirmExit();
        });
  }

  /** Two presses inside {@link #DOUBLE_BACK_MS}, with a line on screen between them. */
  private void confirmExit() {
    long now = SystemClock.elapsedRealtime();
    if (now - lastBackAt < DOUBLE_BACK_MS) {
      finish();
      return;
    }
    lastBackAt = now;
    Toast.makeText(this, R.string.press_back_again, Toast.LENGTH_SHORT).show();
  }

  private void pushFocus(boolean focused) {
    if (web == null) return;
    web.evaluateJavascript(
        "globalThis.__driftHostEvents && globalThis.__driftHostEvents.focus(" + focused + ")", null);
  }

  /**
   * Send a link to the person's own browser, if it is one of the three schemes that may leave.
   *
   * <p>The same rule and the same three schemes as the desktop shell's {@code links.ts}: a
   * {@code file:} or a handler-registered scheme would hand the operating system a document or an
   * application with an argument, chosen by a page.
   */
  void openExternal(String url) {
    if (url == null) return;
    String lower = url.toLowerCase();
    boolean allowed =
        lower.startsWith("http://") || lower.startsWith("https://") || lower.startsWith("mailto:");
    if (!allowed) return;
    if (bridge != null) bridge.openExternal(url);
  }

  /**
   * Complete a download the WebView reported.
   *
   * <p>A `blob:` URL belongs to the page and cannot be read from here, so it goes back to the page
   * and returns as bytes. Anything with a real scheme is somebody's server, and that is the
   * browser's job rather than this application's.
   */
  private void startDownload(String url, String contentDisposition, String mimeType) {
    if (url == null) return;
    if (!url.startsWith("blob:") && !url.startsWith("data:")) {
      openExternal(url);
      return;
    }
    String name = guessFileName(url, contentDisposition, mimeType);
    String script =
        "globalThis.__driftHostEvents && globalThis.__driftHostEvents.saveBlob("
            + jsString(url)
            + ","
            + jsString(name)
            + ")";
    web.evaluateJavascript(script, null);
  }

  /** What the file is called, in the order a browser decides it. */
  private static String guessFileName(String url, String contentDisposition, String mimeType) {
    try {
      String guessed = URLUtil.guessFileName(url, contentDisposition, mimeType);
      if (guessed != null && !guessed.isEmpty()) return guessed;
    } catch (Exception ignored) {
      // A blob URL carries no name, which is the common case and not an error.
    }
    return "download";
  }

  /** A JavaScript string literal, quoted and escaped, because this is built by concatenation. */
  private static String jsString(String value) {
    return "\"" + value.replace("\\", "\\\\").replace("\"", "\\\"") + "\"";
  }

  private String readAsset(String name) {
    try (InputStream in = getAssets().open(name)) {
      ByteArrayOutputStream out = new ByteArrayOutputStream();
      byte[] buffer = new byte[8192];
      int read;
      while ((read = in.read(buffer)) != -1) out.write(buffer, 0, read);
      return out.toString("UTF-8");
    } catch (Exception cause) {
      Log.e(TAG, "could not read " + name, cause);
      return null;
    }
  }

  @Override
  protected void onDestroy() {
    if (web != null) web.destroy();
    super.onDestroy();
  }

  /** Serves the APK's assets through the loader, and sends everything else outside. */
  private static final class LocalContentClient extends WebViewClient {
    private final WebViewAssetLoader loader;
    private final MainActivity host;

    LocalContentClient(WebViewAssetLoader loader, MainActivity host) {
      this.loader = loader;
      this.host = host;
    }

    @Override
    public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
      return loader.shouldInterceptRequest(request.getUrl());
    }

    /**
     * A navigation away from the game opens in the person's browser instead.
     *
     * <p>Left inside the WebView it would replace the game with a web page that has no address
     * bar and no way back — the same reason the desktop shell refuses it.
     */
    @Override
    public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
      String url = request.getUrl().toString();
      if (url.startsWith(ORIGIN)) return false;
      host.openExternal(url);
      return true;
    }
  }

  /**
   * `target="_blank"` and `window.open`, which arrive here rather than as a navigation, and the
   * page's own requests for the player's position, camera and microphone.
   *
   * <p><b>Left unanswered, those requests are refused without a word</b>: the page is told no, the
   * player is never asked, and neither end says why. Each is granted to the game's own origin alone,
   * and only as far as the player granted it.
   */
  private static final class ExternalWindowClient extends WebChromeClient {
    private final MainActivity host;

    ExternalWindowClient(MainActivity host) {
      this.host = host;
    }

    @Override
    public boolean onCreateWindow(
        WebView view, boolean isDialog, boolean isUserGesture, Message resultMsg) {
      /* The URL is not in the message — it is on the element that was hit, which is where a
         WebView keeps it for exactly this case. */
      WebView.HitTestResult hit = view.getHitTestResult();
      host.openExternal(hit == null ? null : hit.getExtra());
      /* False: no window is created, and the game carries on where it was. */
      return false;
    }

    @Override
    public void onGeolocationPermissionsShowPrompt(
        String origin, GeolocationPermissions.Callback callback) {
      if (origin == null || !origin.startsWith(ORIGIN)) {
        callback.invoke(origin, false, false);
        return;
      }
      /* Both at once: from Android 12 a player is asked how exact, and only if both are. */
      host.askFor(
          Arrays.asList(
              Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION),
          () ->
              callback.invoke(
                  origin,
                  host.granted(Manifest.permission.ACCESS_FINE_LOCATION)
                      || host.granted(Manifest.permission.ACCESS_COARSE_LOCATION),
                  /* Not remembered here: Android remembers the player's answer, and can change it. */
                  false));
    }

    @Override
    public void onPermissionRequest(PermissionRequest request) {
      if (!request.getOrigin().toString().startsWith(ORIGIN)) {
        request.deny();
        return;
      }
      List<String> needed = new ArrayList<>();
      for (String resource : request.getResources()) {
        String permission = permissionFor(resource);
        if (permission != null) needed.add(permission);
      }
      host.askFor(
          needed,
          () -> {
            List<String> allowed = new ArrayList<>();
            for (String resource : request.getResources()) {
              String permission = permissionFor(resource);
              if (permission != null && host.granted(permission)) allowed.add(resource);
            }
            if (allowed.isEmpty()) request.deny();
            else request.grant(allowed.toArray(new String[0]));
          });
    }

    /** The permission behind what a page asks for, or null for a thing this host does not give. */
    private static String permissionFor(String resource) {
      if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(resource)) {
        return Manifest.permission.CAMERA;
      }
      if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(resource)) {
        return Manifest.permission.RECORD_AUDIO;
      }
      return null;
    }
  }
}
