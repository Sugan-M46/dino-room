package io.github.suganm46.dinoroom;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/**
 * Dino Room: a plain WebView around the live site, so it runs inside Samsung Kids (which blocks Chrome).
 * Only the Dino Room pages open; every other link is blocked (no open browser inside Kids mode).
 */
public class MainActivity extends Activity {
    private static final String HOME = "https://sugan-m46.github.io/dino-room/";
    private static final int CAM_REQ = 7;
    private WebView web;
    private PermissionRequest pending;

    static boolean allowed(Uri u) {
        return u != null && "https".equals(u.getScheme()) && "sugan-m46.github.io".equals(u.getHost())
                && u.getPath() != null && u.getPath().startsWith("/dino-room");
    }

    // The camera question carries only the site (no /dino-room path), so it cannot use allowed().
    static boolean ourSite(Uri u) {
        return u != null && "https".equals(u.getScheme()) && "sugan-m46.github.io".equals(u.getHost());
    }

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(255, 248, 231));
        setContentView(web);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setSupportMultipleWindows(false);

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
                Uri u = req.getUrl();
                if (allowed(u)) return false;
                if ("intent".equals(u.getScheme())) {
                    try {
                        Intent i = Intent.parseUri(u.toString(), Intent.URI_INTENT_SCHEME);
                        try { startActivity(i); return true; } catch (Exception notInstalled) {
                            String fb = i.getStringExtra("browser_fallback_url");
                            if (fb != null && allowed(Uri.parse(fb))) v.loadUrl(fb);
                        }
                    } catch (Exception ignored) { }
                }
                return true; // block everything else
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(PermissionRequest r) {
                boolean wantsCam = false;
                for (String res : r.getResources())
                    if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(res)) wantsCam = true;
                if (!wantsCam || !ourSite(r.getOrigin())) { r.deny(); return; }
                if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
                    r.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
                } else {
                    pending = r;
                    requestPermissions(new String[]{Manifest.permission.CAMERA}, CAM_REQ);
                }
            }
        });

        if (saved != null) web.restoreState(saved); else web.loadUrl(HOME);
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] results) {
        if (code != CAM_REQ || pending == null) return;
        if (results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED)
            pending.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
        else pending.deny();
        pending = null;
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack(); else super.onBackPressed();
    }

    @Override
    protected void onPause() { super.onPause(); web.onPause(); }

    @Override
    protected void onResume() { super.onResume(); web.onResume(); }
}
