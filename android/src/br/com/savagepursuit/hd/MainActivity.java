package br.com.savagepursuit.hd;

import android.app.Activity;
import android.graphics.Color;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.TextView;
import android.window.OnBackInvokedDispatcher;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;

public final class MainActivity extends Activity {
    // Android's reserved local asset origin gives fetch, Web Audio and localStorage
    // a stable origin without a server, network permission or a JS-to-Java bridge.
    private static final String HOST = "appassets.androidplatform.net";
    private static final String ENTRY = "https://" + HOST + "/game/index.html";
    private WebView game;
    private FrameLayout root;

    private static String type(String path) {
        switch (path.substring(path.lastIndexOf('.') + 1)) {
            case "js": return "application/javascript";
            case "css": return "text/css";
            case "html": return "text/html";
            case "json": return "application/json";
            case "png": return "image/png";
            case "jpg": return "image/jpeg";
            case "wav": return "audio/wav";
            case "woff2": return "font/woff2";
            default: return "application/octet-stream";
        }
    }
    private static WebResourceResponse missing() {
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found",
                Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }
    private final class LocalGame extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest req) {
            return !ENTRY.equals(req.getUrl().toString());
        }
        @Override public WebResourceResponse shouldInterceptRequest(WebView w, WebResourceRequest req) {
            Uri uri = req.getUrl();
            String path = uri.getPath();
            if (!"GET".equals(req.getMethod()) || !"https".equals(uri.getScheme()) ||
                    !HOST.equals(uri.getAuthority()) || path == null || !path.startsWith("/game/") ||
                    path.contains("..") || path.contains("\\") || path.indexOf(0) >= 0) return missing();
            try {
                InputStream data = getAssets().open(path.substring(1));
                Map<String,String> headers = new HashMap<>();
                headers.put("Cache-Control", "no-store");
                headers.put("X-Content-Type-Options", "nosniff");
                if (path.endsWith(".html")) {
                    headers.put("Content-Security-Policy", "default-src 'self'; script-src 'self' 'unsafe-eval'; " +
                        "img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; media-src 'self' blob:; " +
                        "object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'");
                }
                String mime = type(path);
                String encoding = mime.startsWith("text/") || mime.startsWith("application/j") ? "UTF-8" : null;
                return new WebResourceResponse(mime, encoding, 200, "OK", headers, data);
            } catch (IOException ex) { return missing(); }
        }
        @Override public boolean onRenderProcessGone(WebView w, RenderProcessGoneDetail info) {
            root.removeView(w);
            w.destroy();
            game = null;
            if (!isFinishing()) error("The game stopped. Tap to return to the menu.", true);
            return true;
        }
    }
    private void error(String message, boolean retry) {
        TextView warning = new TextView(this);
        warning.setText(message);
        warning.setTextSize(18);
        warning.setTextColor(Color.WHITE);
        warning.setGravity(android.view.Gravity.CENTER);
        warning.setPadding(40, 20, 40, 20);
        if (retry) warning.setOnClickListener(v -> recreate());
        root.addView(warning);
    }
    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        setVolumeControlStream(AudioManager.STREAM_MUSIC);
        root = new FrameLayout(this);
        setContentView(root);
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::gameBack);
        }
        if (Build.VERSION.SDK_INT >= 28) {
            root.setOnApplyWindowInsetsListener((v, insets) -> {
                android.view.DisplayCutout cut = insets.getDisplayCutout();
                v.setPadding(cut == null ? 0 : cut.getSafeInsetLeft(), cut == null ? 0 : cut.getSafeInsetTop(),
                        cut == null ? 0 : cut.getSafeInsetRight(), cut == null ? 0 : cut.getSafeInsetBottom());
                return insets;
            });
        }
        try {
            game = new WebView(this);
        } catch (RuntimeException noWebView) {
            error("Enable or update Android System WebView, then reopen the game.", false);
            return;
        }
        game.setBackgroundColor(Color.rgb(5,27,23));
        game.setOverScrollMode(View.OVER_SCROLL_NEVER);
        game.setHorizontalScrollBarEnabled(false);
        game.setVerticalScrollBarEnabled(false);
        game.setKeepScreenOn(true);
        game.setWebViewClient(new LocalGame());
        WebSettings settings = game.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setSupportZoom(false);
        settings.setTextZoom(100);
        settings.setUserAgentString(settings.getUserAgentString() + " PursuitAndroid/5");
        root.addView(game);
        immerse();
        game.requestFocus();
        game.loadUrl(ENTRY);
    }
    private void immerse() {
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController bars = getWindow().getInsetsController();
            if (bars != null) {
                bars.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                bars.hide(WindowInsets.Type.systemBars());
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY |
                    View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN |
                    View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE |
                    View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
        }
    }
    @Override public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) immerse();
    }
    private void gameBack() {
        if (game == null) { finish(); return; }
        game.evaluateJavascript("!!(window.Remaster && window.Remaster.backAndroid && window.Remaster.backAndroid())",
                handled -> { if (!"true".equals(handled) && !isFinishing()) finish(); });
    }
    @Override public void onBackPressed() { gameBack(); }
    @Override protected void onPause() {
        if (game != null) {
            game.evaluateJavascript("window.dispatchEvent(new Event('blur'))", null);
            game.onPause();
        }
        super.onPause();
    }
    @Override protected void onResume() {
        super.onResume();
        if (game != null) game.onResume();
        immerse();
    }
    @Override protected void onDestroy() {
        if (game != null) {
            root.removeView(game);
            game.destroy();
            game = null;
        }
        super.onDestroy();
    }
}
