package app.qirosophy;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.MimeTypeMap;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import androidx.core.content.FileProvider;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.IOException;
import java.io.OutputStream;
import java.util.Collections;

/** Shows the bundled web app and gives it what a browser page can't have: the camera app and saved files. */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net", HOME = "https://" + HOST + "/index.html";
    private static final int PICK = 1, SHOOT = 2;
    private FrameLayout frame;
    private WebView web;
    private ValueCallback<Uri[]> waiting;
    private Uri photo;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        frame = new FrameLayout(this);
        frame.setBackgroundResource(R.color.seal_red);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            frame.setOnApplyWindowInsetsListener((v, insets) -> {
                Insets i = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(frame);
        clearPhotos();
        openPage();
    }

    private void openPage() {
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.seal_red)); // no black or white flash before the page appears
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        web.addJavascriptInterface(new Phone(), "QirosophyAndroid");
        web.setWebViewClient(new Pages());
        web.setWebChromeClient(new Photos());
        frame.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        web.loadUrl(HOME);
    }

    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() { if (web.canGoBack()) web.goBack(); else super.onBackPressed(); }

    @Override protected void onDestroy() {
        frame.removeAllViews();
        web.destroy();
        super.onDestroy();
    }

    /** Serves the app's own files. The app has no internet permission; links open in the browser. */
    private final class Pages extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri url = request.getUrl();
            if (!"https".equals(url.getScheme())) return null; // data: and blob: stay inside the page
            String path = url.getPath();
            if (HOST.equals(url.getHost()) && path != null) try {
                String type = MimeTypeMap.getSingleton().getMimeTypeFromExtension(MimeTypeMap.getFileExtensionFromUrl(path));
                if (path.endsWith(".js")) type = "text/javascript";
                if (path.endsWith(".woff2")) type = "font/woff2";
                boolean text = type != null && (type.startsWith("text/") || type.equals("image/svg+xml"));
                return new WebResourceResponse(type, text ? "utf-8" : null, getAssets().open("web" + path));
            } catch (IOException e) { /* no such file: answer 404 below */ }
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
        }

        @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri url = request.getUrl();
            if (HOST.equals(url.getHost())) return false;
            if ("https".equals(url.getScheme())) try { startActivity(new Intent(Intent.ACTION_VIEW, url)); } catch (ActivityNotFoundException e) { /* no browser */ }
            return true;
        }

        @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) { // start the page again; it restores its prints
            frame.removeView(view);
            view.destroy();
            answer(null);
            openPage();
            return true;
        }
    }

    /** Take photo opens the phone's camera app, Choose photo its picker. */
    private final class Photos extends WebChromeClient {
        @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
            answer(null);
            waiting = callback;
            boolean shoot = params.isCaptureEnabled();
            try {
                if (shoot) {
                    File folder = new File(getCacheDir(), "photos");
                    folder.mkdirs();
                    photo = FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".photos", File.createTempFile("palm", ".jpg", folder));
                    startActivityForResult(new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, photo)
                            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION), SHOOT);
                } else startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*"), PICK);
            } catch (ActivityNotFoundException | IOException e) {
                answer(null);
                if (shoot) Toast.makeText(MainActivity.this, R.string.no_camera, Toast.LENGTH_LONG).show();
            }
            return true;
        }
    }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (result != RESULT_OK) answer(null);
        else if (request == SHOOT) answer(photo);
        else if (request == PICK) answer(data == null ? null : data.getData());
    }

    private void answer(Uri picked) {
        if (waiting != null) waiting.onReceiveValue(picked == null ? null : new Uri[] { picked });
        waiting = null;
    }

    private void clearPhotos() {
        File[] old = new File(getCacheDir(), "photos").listFiles();
        if (old != null) for (File f : old) f.delete();
    }

    /** Called from src/main/bridge/android.js. */
    private final class Phone {
        @JavascriptInterface public boolean save(String name, String type, String base64) {
            ContentResolver files = getContentResolver();
            ContentValues about = new ContentValues();
            about.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
            about.put(MediaStore.MediaColumns.MIME_TYPE, type);
            about.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
            Uri file = null;
            try {
                file = files.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, about);
                if (file == null) return false;
                try (OutputStream out = files.openOutputStream(file)) { out.write(Base64.decode(base64, Base64.DEFAULT)); }
            } catch (IOException | RuntimeException e) {
                if (file != null) files.delete(file, null, null);
                return false;
            }
            runOnUiThread(() -> Toast.makeText(MainActivity.this, R.string.saved, Toast.LENGTH_SHORT).show());
            return true;
        }
    }
}
