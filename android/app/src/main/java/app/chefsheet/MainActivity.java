package app.chefsheet;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Base64;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.LinearLayout;
import android.widget.Toast;

import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.CustomCredential;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.credentials.exceptions.GetCredentialException;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;
import com.google.android.play.core.review.ReviewManager;
import com.google.android.play.core.review.ReviewManagerFactory;

import org.json.JSONObject;

import java.io.OutputStream;
import java.util.concurrent.Executor;

public class MainActivity extends Activity {

    /* The app moved to app.toquebook.app. Until the cook's saved data has been handed over (the old address
       does it by itself, once), the app starts at the old address; after that it starts at the new one. */
    static final String HOST = "app.toquebook.app";
    static final String OLD_HOST = "plamenn000234.github.io";
    static final String SITE_HOST = "toquebook.app";
    static final java.util.regex.Pattern CARD = java.util.regex.Pattern.compile("^(?:/es)?/r/[^/]*-([0-9a-f]{8})/?$");
    static final int REQ_SAVE = 41;

    WebView web;
    View topBar, bottomBar;
    byte[] pendingBytes;
    /** The address of the page now open: only the app's own pages may use the bridge. */
    volatile String page = "";
    /* A broken saved copy of the app (as on 05.12.2026) must not keep the app closed: if the page does not
       report ready() within START_WAIT, or fails to load, the saved copy is dropped once and the app opens fresh. */
    static final long START_WAIT = 20000;
    volatile boolean started, resetTried, resetting;
    final android.os.Handler handler = new android.os.Handler(android.os.Looper.getMainLooper());

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Color.parseColor("#F3F3F1"));

        topBar = new View(this);
        topBar.setBackgroundColor(Color.parseColor("#E2552B"));
        root.addView(topBar, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0));

        web = new WebView(this);
        root.addView(web, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f));

        bottomBar = new View(this);
        bottomBar.setBackgroundColor(Color.parseColor("#F3F3F1"));
        root.addView(bottomBar, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0));

        root.setOnApplyWindowInsetsListener((v, insets) -> {
            int top, bottom, left, right;
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets i = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.ime() | WindowInsets.Type.displayCutout());
                top = i.top; bottom = i.bottom; left = i.left; right = i.right;
            } else {
                top = insets.getSystemWindowInsetTop();
                bottom = insets.getSystemWindowInsetBottom();
                left = insets.getSystemWindowInsetLeft();
                right = insets.getSystemWindowInsetRight();
            }
            // landscape on phones and tablets: keep content clear of side navigation bars and cutouts
            v.setPadding(left, 0, right, 0);
            topBar.getLayoutParams().height = top;
            bottomBar.getLayoutParams().height = bottom;
            topBar.requestLayout();
            bottomBar.requestLayout();
            return insets;
        });

        setContentView(root);
        getWindow().setStatusBarColor(Color.TRANSPARENT);
        getWindow().setNavigationBarColor(Color.TRANSPARENT);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            if (getWindow().getInsetsController() != null)
                getWindow().getInsetsController().setSystemBarsAppearance(
                        android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS,
                        android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS
                                | android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS);
        } else {
            int f = View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION;
            if (Build.VERSION.SDK_INT >= 26) f |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            root.setSystemUiVisibility(f);
        }

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setUserAgentString(s.getUserAgentString() + " ChefsheetApp/6"); // 5 = can open app.toquebook.app, 6 = ready()/reset

        web.addJavascriptInterface(new Bridge(), "ChefsheetApp");
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                Uri u = req.getUrl();
                if (isApp(u)) return false;
                String card = cardUrl(u);
                if (card != null) { view.loadUrl(card); return true; }
                openExternal(u);
                return true;
            }

            @Override
            public void onPageStarted(WebView view, String url, android.graphics.Bitmap favicon) {
                page = url == null ? "" : url;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                if (resetting && url != null && url.endsWith("/robots.txt")) { clearSavedApp(); return; }
                if (url != null && url.startsWith("https://" + HOST + "/") && !moved())
                    getPreferences(MODE_PRIVATE).edit().putBoolean("moved", true).apply();
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest req, WebResourceError err) {
                if (!req.isForMainFrame()) return;
                if (!resetTried && online()) resetSavedApp();
                else view.loadUrl("file:///android_asset/offline.html");
            }
        });

        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT,
                    () -> { if (web.canGoBack()) web.goBack(); else finish(); });
        }

        // a new install has no saved data at the old address: it starts at the new one straight away
        android.content.SharedPreferences pr = getPreferences(MODE_PRIVATE);
        if (!pr.getBoolean("seen", false)) {
            boolean fresh = false;
            try { android.content.pm.PackageInfo pi = getPackageManager().getPackageInfo(getPackageName(), 0); fresh = pi.firstInstallTime == pi.lastUpdateTime; }
            catch (Exception e) { /* keep the old way */ }
            android.content.SharedPreferences.Editor ed = pr.edit().putBoolean("seen", true);
            if (fresh) ed.putBoolean("moved", true);
            ed.apply();
        }

        if (state != null) web.restoreState(state);
        else web.loadUrl(startUrl(getIntent()));
        handler.postDelayed(this::checkStarted, START_WAIT);
    }

    boolean online() {
        android.net.ConnectivityManager cm = (android.net.ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
        android.net.NetworkInfo n = cm == null ? null : cm.getActiveNetworkInfo();
        return n != null && n.isConnected();
    }

    /** No ready() from the page in time (and it is not still loading): the start is broken, reset once. */
    void checkStarted() {
        if (started || resetTried || isFinishing()) return;
        if (web.getProgress() < 100) { handler.postDelayed(this::checkStarted, 5000); return; }
        if (page.startsWith("https://") && online()) resetSavedApp();
    }

    /** Opens a plain file of the app's address (outside the app's offline worker), then clears the saved copy there. */
    void resetSavedApp() {
        resetTried = true; resetting = true;
        web.loadUrl(home() + "robots.txt");
    }

    void clearSavedApp() {
        String js = "(function(){var d=function(){try{ChefsheetApp.resetDone()}catch(e){}};"
            + "Promise.all([caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k.indexOf('cs3-')==0&&k!='cs3-meta'||k.indexOf('bb-')==0}).map(function(k){return caches.delete(k)}))}),"
            + "navigator.serviceWorker.getRegistrations().then(function(rs){return Promise.all(rs.map(function(r){return r.unregister()}))})]).then(d,d)})()";
        web.evaluateJavascript(js, null);
        handler.postDelayed(() -> { if (resetting) afterReset(); }, 4000); // in case the page cannot call back
    }

    void afterReset() {
        if (!resetting) return;
        resetting = false;
        web.clearCache(false); // the WebView's HTTP cache; saved data (localStorage) is not touched
        web.loadUrl(home());
    }

    boolean moved() { return getPreferences(MODE_PRIVATE).getBoolean("moved", false); }

    String home() { return "https://" + (moved() ? HOST : OLD_HOST) + "/"; }

    static boolean isApp(Uri u) {
        return "https".equals(u.getScheme()) && (HOST.equals(u.getHost()) || OLD_HOST.equals(u.getHost()));
    }

    /** A tech card page on toquebook.app (/r/<name>-<id>/ or /es/r/…) opens that card in the app. */
    String cardUrl(Uri u) {
        if (!"https".equals(u.getScheme()) || u.getPath() == null) return null;
        String h = u.getHost();
        if (!SITE_HOST.equals(h) && !("www." + SITE_HOST).equals(h)) return null;
        java.util.regex.Matcher m = CARD.matcher(u.getPath());
        return m.matches() ? home() + "v3/#r-" + m.group(1) : null;
    }

    String startUrl(Intent i) {
        Uri d = i != null ? i.getData() : null;
        if (d != null) {
            if (isApp(d)) {
                // before the hand-over, links to the new address go through the old one so no saved data is left behind
                if (HOST.equals(d.getHost()) && !moved()) return d.buildUpon().authority(OLD_HOST).build().toString();
                return d.toString();
            }
            String card = cardUrl(d);
            if (card != null) return card;
        }
        return home();
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        Uri d = intent.getData();
        if (d != null) web.loadUrl(startUrl(intent));
    }

    void openExternal(Uri u) {
        Intent i = "mailto".equals(u.getScheme()) ? new Intent(Intent.ACTION_SENDTO, u) : new Intent(Intent.ACTION_VIEW, u);
        try { startActivity(i); } catch (ActivityNotFoundException e) { toast("No app can open this link"); }
    }

    boolean askedNotif;

    /** Once per session: allow notifications (Android 13+) and exact alarms (Android 12+), so timers ring on time. */
    void askNotifications() {
        if (askedNotif) return;
        askedNotif = true;
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) != android.content.pm.PackageManager.PERMISSION_GRANTED) {
            runOnUiThread(() -> requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS}, 42));
            return;
        }
        android.app.AlarmManager am = (android.app.AlarmManager) getSystemService(Context.ALARM_SERVICE);
        if (Build.VERSION.SDK_INT >= 31 && !am.canScheduleExactAlarms()
                && !getPreferences(MODE_PRIVATE).getBoolean("askedExact", false)) {
            getPreferences(MODE_PRIVATE).edit().putBoolean("askedExact", true).apply();
            runOnUiThread(() -> {
                toast("Allow alarms so timers ring on time with the screen off");
                try {
                    startActivity(new Intent(android.provider.Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + getPackageName())));
                } catch (ActivityNotFoundException e) { /* settings screen missing */ }
            });
        }
    }

    void toast(String t) { Toast.makeText(this, t, Toast.LENGTH_SHORT).show(); }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req != REQ_SAVE) return;
        byte[] b = pendingBytes;
        pendingBytes = null;
        if (res != RESULT_OK || data == null || data.getData() == null || b == null) return;
        try (OutputStream o = getContentResolver().openOutputStream(data.getData())) {
            o.write(b);
            toast("Saved");
        } catch (Exception e) {
            toast("Could not save the file");
        }
    }

    void googleResult(String token) {
        web.evaluateJavascript("window.chefsheetGoogle && window.chefsheetGoogle(" + JSONObject.quote(token) + ")", null);
    }

    boolean trusted() {
        try { return isApp(Uri.parse(page)); } catch (Exception e) { return false; }
    }

    class Bridge {
        /** The app calls this once it has started (3.1+). */
        @JavascriptInterface
        public void ready() { started = true; }

        @JavascriptInterface
        public void resetDone() { runOnUiThread(MainActivity.this::afterReset); }

        @JavascriptInterface
        public String saveFile(String name, String mime, String base64) {
            if (!trusted()) return "error";
            try {
                pendingBytes = Base64.decode(base64, Base64.DEFAULT);
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType(mime);
                i.putExtra(Intent.EXTRA_TITLE, name);
                runOnUiThread(() -> {
                    try { startActivityForResult(i, REQ_SAVE); }
                    catch (ActivityNotFoundException e) { toast("No app can save files"); }
                });
                return "ok";
            } catch (Exception e) {
                return "error";
            }
        }

        @JavascriptInterface
        public void shareText(String title, String text) {
            if (!trusted()) return;
            Intent i = new Intent(Intent.ACTION_SEND);
            i.setType("text/plain");
            i.putExtra(Intent.EXTRA_SUBJECT, title);
            i.putExtra(Intent.EXTRA_TEXT, text);
            runOnUiThread(() -> startActivity(Intent.createChooser(i, title)));
        }

        @JavascriptInterface
        public void copyText(String text) {
            if (!trusted()) return;
            ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
            cm.setPrimaryClip(ClipData.newPlainText("Toquebook", text));
        }

        @JavascriptInterface
        public void setTimer(String id, double endAt, String label) {
            if (!trusted()) return;
            askNotifications();
            TimerReceiver.channel(MainActivity.this);
            TimerReceiver.schedule(MainActivity.this, id, (long) endAt, label);
        }

        @JavascriptInterface
        public void setReminder(String id, double at, String title, String text) {
            if (!trusted()) return;
            askNotifications();
            ReminderReceiver.channel(MainActivity.this);
            ReminderReceiver.schedule(MainActivity.this, id, (long) at, title, text);
        }

        @JavascriptInterface
        public void cancelReminder(String id) {
            ReminderReceiver.cancel(MainActivity.this, id);
        }

        @JavascriptInterface
        public void cancelTimer(String id) {
            TimerReceiver.cancel(MainActivity.this, id);
        }

        /** Google sign-in with Credential Manager: the ID token goes back to the page through window.chefsheetGoogle(token). */
        @JavascriptInterface
        public void googleSignIn(String clientId) {
            if (!trusted()) return;
            runOnUiThread(() -> {
                GetSignInWithGoogleOption option = new GetSignInWithGoogleOption.Builder(clientId).build();
                GetCredentialRequest request = new GetCredentialRequest.Builder().addCredentialOption(option).build();
                Executor onUi = MainActivity.this::runOnUiThread;
                CredentialManager.create(MainActivity.this).getCredentialAsync(MainActivity.this, request, new android.os.CancellationSignal(), onUi,
                    new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                        @Override
                        public void onResult(GetCredentialResponse response) {
                            String token = "";
                            Credential c = response.getCredential();
                            if (c instanceof CustomCredential && GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(c.getType())) {
                                try { token = GoogleIdTokenCredential.createFrom(((CustomCredential) c).getData()).getIdToken(); }
                                catch (Exception e) { token = ""; }
                            }
                            googleResult(token);
                        }

                        @Override
                        public void onError(GetCredentialException e) {
                            if (!(e instanceof GetCredentialCancellationException))
                                Toast.makeText(MainActivity.this, "Google sign-in is not available on this device", Toast.LENGTH_LONG).show();
                            googleResult("");
                        }
                    });
            });
        }

        /** Asks Google Play to show its rating sheet. Play may show nothing (quota); the page never learns the answer. */
        @JavascriptInterface
        public void requestReview() {
            if (!trusted()) return;
            runOnUiThread(() -> {
                ReviewManager m = ReviewManagerFactory.create(MainActivity.this);
                m.requestReviewFlow().addOnCompleteListener(t -> {
                    if (t.isSuccessful() && !isFinishing()) m.launchReviewFlow(MainActivity.this, t.getResult());
                });
            });
        }

        @JavascriptInterface
        public void keepScreenOn(boolean on) {
            if (!trusted()) return;
            runOnUiThread(() -> {
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }
    }
}
