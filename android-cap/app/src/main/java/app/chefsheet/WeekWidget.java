package app.chefsheet;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;

/**
 * The widget on the phone's first screen: what is for dinner today and what is still to buy. The app writes the words for
 * every day of the week ahead (app/src/core/widget.ts); here only the day is picked, so it stays right for days when
 * nobody opens the app.
 */
public class WeekWidget extends AppWidgetProvider {

    static final String KEY = "widget", TICK = "app.chefsheet.WIDGET_DAY";

    /** New text from the app. Nothing is drawn when it is the same as before. */
    static void save(Context c, String json) {
        if (json.equals(c.getSharedPreferences(KEY, Context.MODE_PRIVATE).getString(KEY, ""))) return;
        c.getSharedPreferences(KEY, Context.MODE_PRIVATE).edit().putString(KEY, json).apply();
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        draw(c, m, m.getAppWidgetIds(new ComponentName(c, WeekWidget.class)));
    }

    /** The line of this day; the invitation to plan when the week has none. */
    static JSONObject line(JSONObject all, String day) {
        JSONArray d = all.optJSONArray("days");
        for (int i = 0; d != null && i < d.length(); i++) if (day.equals(d.optJSONObject(i).optString("d"))) return d.optJSONObject(i);
        return all.optJSONObject("none");
    }

    static PendingIntent open(Context c, String hash, int code) {
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(MainActivity.HOME + hash), c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(c, code, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static void draw(Context c, AppWidgetManager m, int[] ids) {
        if (ids.length == 0) return;
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.week_widget);
        JSONObject all = null;
        try { all = new JSONObject(c.getSharedPreferences(KEY, Context.MODE_PRIVATE).getString(KEY, "")); } catch (Exception e) { /* the app was not opened since the widget was put here */ }
        JSONObject x = all == null ? null : line(all, new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date()));
        String s = x == null ? "" : x.optString("s");
        v.setTextViewText(R.id.w_head, x == null ? c.getString(R.string.short_week) : x.optString("h"));
        v.setTextViewText(R.id.w_dish, x == null ? c.getString(R.string.widget_none) : x.optString("t"));
        v.setTextViewText(R.id.w_sub, s);
        v.setViewVisibility(R.id.w_sub, s.isEmpty() ? View.GONE : View.VISIBLE);
        v.setOnClickPendingIntent(R.id.w_day, open(c, x == null ? "#week" : x.optString("u", "#week"), 71));
        JSONObject buy = all == null ? null : all.optJSONObject("buy");
        v.setViewVisibility(R.id.w_buy, buy == null ? View.GONE : View.VISIBLE);
        if (buy != null) {
            StringBuilder b = new StringBuilder();
            JSONArray it = buy.optJSONArray("items");
            for (int i = 0; it != null && i < it.length(); i++) b.append(i == 0 ? "" : ", ").append(it.optString(i));
            v.setTextViewText(R.id.w_left, buy.optString("h"));
            v.setTextViewText(R.id.w_items, b);
            v.setViewVisibility(R.id.w_items, b.length() == 0 ? View.GONE : View.VISIBLE);
            v.setOnClickPendingIntent(R.id.w_buy, open(c, buy.optString("u", "#week?v=2"), 72));
        }
        m.updateAppWidget(ids, v);
        nextDay(c);
    }

    /** Draws again just after midnight. A few minutes late is fine, so no exact alarm. */
    static void nextDay(Context c) {
        Calendar t = Calendar.getInstance();
        t.add(Calendar.DAY_OF_YEAR, 1);
        t.set(Calendar.HOUR_OF_DAY, 0); t.set(Calendar.MINUTE, 1); t.set(Calendar.SECOND, 0);
        ((AlarmManager) c.getSystemService(Context.ALARM_SERVICE)).set(AlarmManager.RTC, t.getTimeInMillis(), tick(c));
    }

    static PendingIntent tick(Context c) {
        return PendingIntent.getBroadcast(c, 73, new Intent(c, WeekWidget.class).setAction(TICK), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    @Override
    public void onReceive(Context c, Intent i) {
        super.onReceive(c, i);
        String a = i.getAction();
        if (TICK.equals(a) || Intent.ACTION_TIMEZONE_CHANGED.equals(a) || Intent.ACTION_TIME_CHANGED.equals(a)) {
            AppWidgetManager m = AppWidgetManager.getInstance(c);
            draw(c, m, m.getAppWidgetIds(new ComponentName(c, WeekWidget.class)));
        }
    }

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) { draw(c, m, ids); }

    @Override
    public void onDisabled(Context c) { ((AlarmManager) c.getSystemService(Context.ALARM_SERVICE)).cancel(tick(c)); }
}
