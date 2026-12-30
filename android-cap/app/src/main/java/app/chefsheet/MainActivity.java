package app.chefsheet;

import android.annotation.SuppressLint;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Base64;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebView;
import android.widget.Toast;

import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.SystemBarStyle;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.CustomCredential;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.credentials.exceptions.GetCredentialException;

import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;
import com.google.android.play.core.review.ReviewManager;
import com.google.android.play.core.review.ReviewManagerFactory;

import org.json.JSONObject;

import java.io.OutputStream;
import java.util.concurrent.Executor;

/**
 * Toquebook 3.x on Capacitor. The app (v3/, tech cards, Learn) is built into the APK and served by Capacitor at
 * https://app.toquebook.app/, the same address the 2.x app opened. Saved data (favourites, orders, notes: bb-* in
 * localStorage) is kept per address, so it is still there after the update. Opens with no network at all.
 * The page talks to Android through the same window.ChefsheetApp bridge as 2.x, so the web app needs no changes.
 */
public class MainActivity extends BridgeActivity {

    static final String HOST = "app.toquebook.app";
    static final String OLD_HOST = "plamenn000234.github.io";
    static final String SITE_HOST = "toquebook.app";
    static final String HOME = "https://" + HOST + "/";
    static final java.util.regex.Pattern CARD = java.util.regex.Pattern.compile("^(?:/es)?/r/[^/]*-([0-9a-f]{8})/?$");

    byte[] pendingBytes;
    ActivityResultLauncher<Intent> saveLauncher;
    Speaker speaker;

    @SuppressLint({"AddJavascriptInterface", "SetJavaScriptEnabled"})
    @Override
    protected void onCreate(Bundle state) {
        saveLauncher = registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), r -> saved(r.getResultCode(), r.getData()));
        super.onCreate(state);
        WebView web = bridge.getWebView();
        web.addJavascriptInterface(new Bridge(), "ChefsheetApp");

        // edge to edge with the page kept clear of the status bar, navigation bar, cutouts and keyboard (as in 2.x)
        // (androidx EdgeToEdge instead of the bar colour calls Play reports as deprecated: transparent bars on every Android
        // version the app supports; light icons on both, because the app frame is graphite at the top and at the bottom)
        EdgeToEdge.enable(this, SystemBarStyle.dark(Color.TRANSPARENT), SystemBarStyle.dark(Color.TRANSPARENT));
        ViewGroup root = (ViewGroup) web.getParent();
        root.setBackgroundColor(Color.parseColor("#1C1F23"));
        web.setBackgroundColor(Color.parseColor("#1C1F23"));
        // the status bar area in the graphite of the app frame (index.html theme-color)
        View topBar = new View(this);
        topBar.setBackgroundColor(Color.parseColor("#1C1F23"));
        root.addView(topBar, new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0));
        ViewCompat.setOnApplyWindowInsetsListener(root, (v, insets) -> {
            Insets i = insets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout() | WindowInsetsCompat.Type.ime());
            ViewGroup.MarginLayoutParams lp = (ViewGroup.MarginLayoutParams) web.getLayoutParams();
            lp.setMargins(i.left, i.top, i.right, i.bottom);
            web.setLayoutParams(lp);
            topBar.getLayoutParams().height = i.top;
            topBar.requestLayout();
            return WindowInsetsCompat.CONSUMED;
        });
        WindowInsetsControllerCompat wic = WindowCompat.getInsetsController(getWindow(), root);
        wic.setAppearanceLightStatusBars(false);
        wic.setAppearanceLightNavigationBars(false);

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (web.canGoBack()) web.goBack();
                else finish();
            }
        });

        bridge.addWebViewListener(new WebViewListener() {
            @Override
            public void onPageLoaded(WebView v) {
                String u = v.getUrl();
                if (u != null && moving && OLD_HOST.equals(Uri.parse(u).getHost())) v.evaluateJavascript(HAND_OVER, null);
            }

            /* Android may end the page's renderer while the app is in the background (it needs the memory), or the
               renderer crashes. Capacitor then lets the whole app be killed and the cook comes back to a blank screen
               (Plamen 15.12: white screen after minimising). Instead: drop the dead WebView and open the app again on
               the screen it was showing. Three times in a minute means something is badly wrong: then let it end. */
            @Override
            public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                long now = android.os.SystemClock.elapsedRealtime();
                if (now - goneAt > 60000) goneCount = 0;
                goneAt = now;
                if (++goneCount > 3) return false;
                String u = v.getUrl();
                if (u != null && HOST.equals(Uri.parse(u).getHost())) reopen = u;
                android.util.Log.w("Toquebook", "WebView renderer gone (crash " + (d != null && d.didCrash()) + "), opening again: " + reopen);
                ViewGroup p = (ViewGroup) v.getParent();
                if (p != null) p.removeView(v); // Capacitor destroys it with the activity
                recreate();
                return true;
            }
        });

        created = true;
        String start = startUrl(getIntent());
        if (reopen != null) { web.loadUrl(reopen); reopen = null; } // back after the renderer was gone
        else if (state == null && start != null) web.loadUrl(start);
        // the old address did not answer in time (bad network): open the app, try the hand-over at the next start
        if (moving) web.postDelayed(() -> {
            String u = web.getUrl();
            if (moving && (u == null || !HOST.equals(Uri.parse(u).getHost()))) { moving = false; web.loadUrl(HOME); }
        }, 20000);
    }

    /** Capacitor passes the start intent to onNewIntent during super.onCreate: links are handled once, by onCreate. */
    boolean created;
    /** The address to open after the page's renderer was gone (see onRenderProcessGone), and how often that happened. */
    static String reopen;
    static long goneAt;
    static int goneCount;
    /** This start opened the old address to bring the cook's saved data over (see startUrl). */
    volatile boolean moving;

    /* On the old address: pack everything saved there into the link and open the app (core/move.ts reads "#move=j…").
       Done here, not by the page, because the page there may be an old saved copy that cannot reach the built-in app. */
    static final String HAND_OVER = "(function(){try{var d={};for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);"
        + "if(k!=='bb-moved'&&k!=='bb-lazy-reload')d[k]=localStorage.getItem(k)}"
        + "var b=btoa(unescape(encodeURIComponent(JSON.stringify({h:'',d:d})))).replace(/\\+/g,'-').replace(/\\//g,'_').replace(/=+$/,'');"
        + "localStorage.setItem('bb-moved',String(Date.now()));location.replace('https://" + HOST + "/#move=j'+b)}"
        + "catch(e){location.replace('https://" + HOST + "/')}})()";

    boolean online() {
        android.net.ConnectivityManager cm = (android.net.ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
        android.net.NetworkInfo n = cm == null ? null : cm.getActiveNetworkInfo();
        return n != null && n.isConnected();
    }

    boolean freshInstall() {
        try { android.content.pm.PackageInfo pi = getPackageManager().getPackageInfo(getPackageName(), 0); return pi.firstInstallTime == pi.lastUpdateTime; }
        catch (Exception e) { return false; }
    }

    SharedPreferences prefs() { return getPreferences(MODE_PRIVATE); } // same file as the 2.x app ("MainActivity")

    /**
     * Where to open, or null for the app's own start page (Capacitor already loads it).
     * A cook who used 2.x before it moved to app.toquebook.app still has saved data at the old address: that page
     * packs it into the link and opens the new address once (core/move.ts), as 2.6–2.8 did.
     */
    String startUrl(Intent i) {
        String link = intentUrl(i);
        SharedPreferences p = prefs();
        if (!p.getBoolean("moved", false)) {
            // a new install has nothing at the old address; an update from 2.x before 2.6 may (2.6+ moved by itself)
            if (freshInstall()) p.edit().putBoolean("moved", true).apply();
            else if (online()) { moving = true; return "https://" + OLD_HOST + "/privacy.html"; } // a light page outside the old app; offline: next start
        }
        return link;
    }

    static final java.util.regex.Pattern WEB = java.util.regex.Pattern.compile("https?://[^\\s<>\"]+");

    /** What an intent opens: a link of ours, or a web page shared from the browser, which goes to the import screen. */
    static String intentUrl(Intent i) {
        if (i == null) return null;
        if (Intent.ACTION_SEND.equals(i.getAction())) {
            String t = i.getStringExtra(Intent.EXTRA_TEXT);
            java.util.regex.Matcher m = t == null ? null : WEB.matcher(t);
            // t = a new address every time, or sharing the same page twice would change nothing
            return m != null && m.find() ? HOME + "#import?url=" + Uri.encode(m.group()) + "&t=" + System.currentTimeMillis() : null;
        }
        return i.getData() == null ? null : linkUrl(i.getData());
    }

    /** An app link (app.toquebook.app or the old address) or a tech card page of toquebook.app, as an address inside the app. */
    static String linkUrl(Uri u) {
        if (!"https".equals(u.getScheme()) || u.getHost() == null) return null;
        String h = u.getHost(), path = u.getPath() == null ? "/" : u.getPath();
        if (HOST.equals(h) || OLD_HOST.equals(h)) {
            // the start page (/) passes the query and #screen on to /v3/ after it has tidied up
            return HOME + (u.getEncodedQuery() != null ? "?" + u.getEncodedQuery() : "") + (u.getEncodedFragment() != null ? "#" + u.getEncodedFragment() : "");
        }
        if (SITE_HOST.equals(h) || ("www." + SITE_HOST).equals(h)) {
            java.util.regex.Matcher m = CARD.matcher(path);
            if (m.matches()) return HOME + "#r-" + m.group(1);
        }
        return null;
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        if (!created) return;
        String u = intentUrl(intent);
        if (u != null) bridge.getWebView().loadUrl(u);
    }

    void saved(int res, Intent data) {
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
        if (Build.VERSION.SDK_INT >= 31 && !am.canScheduleExactAlarms() && !prefs().getBoolean("askedExact", false)) {
            prefs().edit().putBoolean("askedExact", true).apply();
            runOnUiThread(() -> {
                toast("Allow alarms so timers ring on time with the screen off");
                try {
                    startActivity(new Intent(android.provider.Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + getPackageName())));
                } catch (ActivityNotFoundException e) { /* settings screen missing */ }
            });
        }
    }

    void toast(String t) { Toast.makeText(this, t, Toast.LENGTH_SHORT).show(); }

    void googleResult(String token) {
        bridge.getWebView().evaluateJavascript("window.chefsheetGoogle && window.chefsheetGoogle(" + JSONObject.quote(token) + ")", null);
    }

    /** Only the app's own pages may use the bridge (Capacitor opens every other address in the browser). */
    volatile String page = HOME;

    boolean trusted() {
        runOnUiThread(() -> { String u = bridge.getWebView().getUrl(); if (u != null) page = u; });
        try { return HOST.equals(Uri.parse(page).getHost()); } catch (Exception e) { return false; }
    }

    Speaker speaker() {
        if (speaker == null) speaker = new Speaker(this, () -> bridge.getWebView().evaluateJavascript("window.chefsheetVoice && window.chefsheetVoice()", null));
        return speaker;
    }

    // a voice that goes on after the app is put away has nobody to stop it
    @Override
    public void onStop() {
        if (speaker != null) speaker.hush();
        super.onStop();
    }

    @Override
    public void onDestroy() {
        if (speaker != null) speaker.close();
        super.onDestroy();
    }

    class Bridge {
        /** The app calls this once it has started. The app is built in, so there is nothing to repair here. */
        @JavascriptInterface
        public void ready() {
            // the app has started on its own address: after a hand-over the old address is not needed again
            if (moving) { moving = false; prefs().edit().putBoolean("moved", true).apply(); }
        }

        @JavascriptInterface
        public void resetDone() { }

        /** 3 = Capacitor build with the app inside (the page may ask, e.g. to skip its own offline worker). */
        @JavascriptInterface
        public int shell() { return 3; }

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
                    try { saveLauncher.launch(i); }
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
        public void cancelReminder(String id) { ReminderReceiver.cancel(MainActivity.this, id); }

        /** The week for the widget on the first screen, see app/src/core/widget.ts. */
        @JavascriptInterface
        public void widget(String json) { if (trusted() && json != null && json.length() < 20000) WeekWidget.save(MainActivity.this, json); }

        @JavascriptInterface
        public void cancelTimer(String id) { TimerReceiver.cancel(MainActivity.this, id); }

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

        /** Reads a sentence aloud after the ones before it, in "en" or "es"; hush() stops and forgets the rest. */
        @JavascriptInterface
        public void speak(String text, String lang) {
            if (!trusted()) return;
            runOnUiThread(() -> speaker().speak(text, lang));
        }

        @JavascriptInterface
        public void hush() { runOnUiThread(() -> { if (speaker != null) speaker.hush(); }); }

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
