package com.forma.app;
import android.app.Activity;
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
import org.json.JSONObject;

public class MainActivity extends Activity {
  static final int BUNDLED_WEB = 6, APK_VERSION = 7;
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

  class Bridge {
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
