package app.chefsheet;

import android.app.Activity;
import android.appwidget.AppWidgetHost;
import android.appwidget.AppWidgetHostView;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.os.Bundle;
import android.view.ViewGroup;
import android.widget.FrameLayout;

/** Stands in for the phone's first screen: holds the real widget, so app/tests/android.mjs can read and tap it. Needs "appwidget grantbind" from adb. */
public class WidgetTest extends Activity {
    AppWidgetHost host;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        host = new AppWidgetHost(this, 7);
        host.deleteHost();
        int id = host.allocateAppWidgetId();
        AppWidgetManager m = AppWidgetManager.getInstance(this);
        boolean ok = m.bindAppWidgetIdIfAllowed(id, new ComponentName(this, WeekWidget.class));
        FrameLayout f = new FrameLayout(this);
        f.setBackgroundColor(0xFF7A8B99);
        setContentView(f);
        if (!ok) { setTitle("not allowed"); return; }
        AppWidgetHostView v = host.createView(getApplicationContext(), id, m.getAppWidgetInfo(id));
        float d = getResources().getDisplayMetrics().density;
        FrameLayout.LayoutParams p = new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, (int) (170 * d));
        p.setMargins((int) (12 * d), (int) (120 * d), (int) (12 * d), 0);
        f.addView(v, p);
    }

    @Override
    protected void onStart() { super.onStart(); host.startListening(); }

    @Override
    protected void onStop() { super.onStop(); host.stopListening(); }
}
