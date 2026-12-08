package com.forma.app;
import android.Manifest;
import android.animation.ValueAnimator;
import android.app.Activity;
import android.content.Context;
import android.content.pm.PackageManager;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Build;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import org.json.JSONArray;
import org.json.JSONObject;

public class MainActivity extends Activity implements SensorEventListener {
  static final int BUNDLED_WEB = 84, APK_VERSION = 13;
  // contents API is fresh within ~60 s; raw.githubusercontent caches for 5 min
  static final String API = "https://api.github.com/repos/yaroslavbure-byte/belok/contents/";
  static final String APK_URL = "https://github.com/yaroslavbure-byte/belok/raw/forma-app/Forma.apk";
  static final String ASSET = "file:///android_asset/index.html";
  WebView w;
  SharedPreferences prefs;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    prefs = getSharedPreferences("upd", MODE_PRIVATE);
    getWindow().setStatusBarColor(Color.parseColor("#FFF4EE"));
    getWindow().setNavigationBarColor(Color.WHITE);
    getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
    w = new WebView(this);
    WebSettings s = w.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setAllowFileAccess(true);
    s.setTextZoom(100); // system font scale broke the layout
    w.setBackgroundColor(Color.parseColor("#FFF4EE"));
    w.addJavascriptInterface(new Bridge(), "Android");
    load();
    setContentView(w);
    Store.schedule(this);
  }

  // ---- steps: live while the app is open; the 23:55 alarm and the next open catch the rest ----
  static boolean stepsAllowed(Context c) {
    return Build.VERSION.SDK_INT < 29 || c.checkSelfPermission(Manifest.permission.ACTIVITY_RECOGNITION) == PackageManager.PERMISSION_GRANTED;
  }
  Sensor counter() {
    SensorManager sm = getSystemService(SensorManager.class);
    return sm == null ? null : sm.getDefaultSensor(Sensor.TYPE_STEP_COUNTER);
  }
  void listen() {
    Sensor s = counter();
    if (s != null && stepsAllowed(this) && Store.sp(this).getBoolean("stepsOn", false))
      getSystemService(SensorManager.class).registerListener(this, s, SensorManager.SENSOR_DELAY_UI);
  }
  @Override protected void onResume() { super.onResume(); listen(); if (w != null) w.evaluateJavascript("window.onNativeResume && window.onNativeResume()", null); }
  @Override protected void onPause() { super.onPause(); getSystemService(SensorManager.class).unregisterListener(this); }
  @Override public void onSensorChanged(SensorEvent e) { Store.steps(this, e.values[0]); }
  @Override public void onAccuracyChanged(Sensor s, int a) { }
  @Override public void onRequestPermissionsResult(int code, String[] p, int[] r) {
    if (code == 31) { if (hr.allowed()) hr.scan(); else hr.event("error", "msg", "permission"); return; }
    if (code == 11 && stepsAllowed(this)) { Store.sp(this).edit().putBoolean("stepsOn", true).apply(); listen(); }
    if (w != null) w.evaluateJavascript("window.onNativeResume && window.onNativeResume()", null);
  }

  void load() {
    File f = new File(getFilesDir(), "index.html");
    if (f.exists() && prefs.getInt("web", 0) > BUNDLED_WEB) {
      try {
        // same base URL as the bundled page, so localStorage (same origin) is kept
        w.loadDataWithBaseURL(ASSET, new String(read(new FileInputStream(f)), "UTF-8"), "text/html", "UTF-8", null);
        return;
      } catch (Exception e) { /* fall back to bundled */ }
    }
    w.loadUrl(ASSET);
  }

  static byte[] read(InputStream in) throws Exception {
    ByteArrayOutputStream out = new ByteArrayOutputStream();
    byte[] buf = new byte[16384];
    for (int n; (n = in.read(buf)) > 0; ) out.write(buf, 0, n);
    in.close();
    return out.toByteArray();
  }

  static byte[] get(String url) throws Exception {
    HttpURLConnection c = (HttpURLConnection) new URL(API + url + "?ref=forma-app&t=" + System.currentTimeMillis()).openConnection();
    c.setConnectTimeout(10000);
    c.setReadTimeout(20000);
    c.setUseCaches(false);
    c.setRequestProperty("Accept", "application/vnd.github.raw");
    if (c.getResponseCode() != 200) throw new Exception("HTTP " + c.getResponseCode());
    return read(c.getInputStream());
  }

  void reply(final String s) {
    runOnUiThread(() -> w.evaluateJavascript("window.onUpdate && window.onUpdate('" + s + "')", null));
  }

  static final int LIGHT_BG = Color.parseColor("#FFF4EE"), DARK_BG = Color.parseColor("#0B0A0D");
  static final int NAV_LIGHT = Color.WHITE, NAV_DARK = Color.parseColor("#16131A");
  boolean dark = false;

  void applyDark(boolean d) {
    if (d == dark) return;
    dark = d;
    ValueAnimator a = ValueAnimator.ofFloat(0f, 1f);
    a.setDuration(550);
    a.addUpdateListener(v -> {
      float t = (float) v.getAnimatedValue(), k = d ? t : 1 - t;
      getWindow().setStatusBarColor(blend(LIGHT_BG, DARK_BG, k));
      getWindow().setNavigationBarColor(blend(NAV_LIGHT, NAV_DARK, k));
    });
    a.start();
    getWindow().getDecorView().setSystemUiVisibility(d ? 0 : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
  }

  static int blend(int a, int b, float k) {
    return Color.rgb(
      Math.round(Color.red(a) + (Color.red(b) - Color.red(a)) * k),
      Math.round(Color.green(a) + (Color.green(b) - Color.green(a)) * k),
      Math.round(Color.blue(a) + (Color.blue(b) - Color.blue(a)) * k));
  }

  // live pulse from a BLE heart-rate sensor (Garmin broadcast / chest strap) → window.onHr
  final HeartRate hr = new HeartRate(this, json -> runOnUiThread(() -> { if (w != null) w.evaluateJavascript("window.onHr && window.onHr(" + json + ")", null); }));

  class Bridge {
    @JavascriptInterface public void hrScan() { runOnUiThread(hr::scan); }
    @JavascriptInterface public void hrConnect(String addr) { runOnUiThread(() -> hr.connect(addr)); }
    @JavascriptInterface public void hrConnectLast() { runOnUiThread(hr::connectLast); }
    @JavascriptInterface public void hrDisconnect() { runOnUiThread(hr::disconnect); }
    @JavascriptInterface public void hrStart() { hr.start(); }
    @JavascriptInterface public String hrSummary(boolean stop) { return hr.summary(stop); }
    @JavascriptInterface public String hrSaved() { return Store.sp(MainActivity.this).getString("hrAddr", ""); }
    @JavascriptInterface public String stepsState() {
      if (counter() == null) return "none";
      return stepsAllowed(MainActivity.this) && Store.sp(MainActivity.this).getBoolean("stepsOn", false) ? "on" : "off";
    }
    @JavascriptInterface public void enableSteps() {
      runOnUiThread(() -> {
        if (stepsAllowed(MainActivity.this)) { Store.sp(MainActivity.this).edit().putBoolean("stepsOn", true).apply(); listen(); }
        else requestPermissions(new String[]{Manifest.permission.ACTIVITY_RECOGNITION}, 11);
      });
    }
    @JavascriptInterface public String stepsJson() { return Store.obj(MainActivity.this, "steps").toString(); }
    @JavascriptInterface public void saveSummary(String day, String title, String text) {
      try {
        JSONObject all = Store.obj(MainActivity.this, "summaries");
        all.put(day, new JSONObject().put("title", title).put("text", text));
        Store.put(MainActivity.this, "summaries", all);
      } catch (Exception ignored) { }
    }
    @JavascriptInterface public void setReminders(String json) {
      try { Store.put(MainActivity.this, "reminders", new JSONObject(json)); } catch (Exception ignored) { }
      if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
        runOnUiThread(() -> requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 12));
      Store.schedule(MainActivity.this);
    }
    @JavascriptInterface public void setTaken(String day, String kindsJson) {
      try { JSONObject t = Store.obj(MainActivity.this, "taken"); t.put(day, new JSONArray(kindsJson)); Store.put(MainActivity.this, "taken", t); } catch (Exception ignored) { }
      Store.schedule(MainActivity.this);
    }
    @JavascriptInterface public String pendingTaken() {
      String s = Store.obj(MainActivity.this, "pending").toString();
      Store.put(MainActivity.this, "pending", new JSONObject());
      return s;
    }

    @JavascriptInterface public void setDark(final boolean d) {
      runOnUiThread(() -> applyDark(d));
    }

    @JavascriptInterface public void update(final String current) {
      new Thread(() -> {
        try {
          JSONObject v = new JSONObject(new String(get("version.json"), "UTF-8"));
          int cur = Integer.parseInt(current.trim());
          if (v.optInt("apk", 0) > APK_VERSION) {
            reply("apk");
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(APK_URL)));
          } else if (v.optInt("web", 0) > cur) {
            byte[] html = get("index.html");
            if (html.length < 1000) throw new Exception("bad file");
            File tmp = new File(getFilesDir(), "index.tmp");
            FileOutputStream o = new FileOutputStream(tmp);
            o.write(html);
            o.close();
            if (!tmp.renameTo(new File(getFilesDir(), "index.html"))) throw new Exception("rename");
            prefs.edit().putInt("web", v.optInt("web")).apply();
            reply("done");
            w.postDelayed(MainActivity.this::load, 900);
          } else reply("latest");
        } catch (Exception e) { reply("error"); }
      }).start();
    }
  }
}
