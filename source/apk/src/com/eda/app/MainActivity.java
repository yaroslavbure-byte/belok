package com.eda.app;
import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.zip.GZIPInputStream;
import org.json.JSONArray;
import org.json.JSONObject;

public class MainActivity extends Activity {
  static final int BUNDLED_WEB = 6, APK_VERSION = 5;
  static final String BRANCH = "eda-app";
  // contents API is fresh within ~60 s; raw.githubusercontent caches for 5 min
  static final String API = "https://api.github.com/repos/yaroslavbure-byte/belok/contents/";
  static final String RAW = "https://raw.githubusercontent.com/yaroslavbure-byte/belok/" + BRANCH + "/";
  static final String ASSET = "file:///android_asset/index.html";
  static final int BG = Color.parseColor("#0B0A0D");
  WebView w;
  SharedPreferences prefs;
  SQLiteDatabase db;
  PermissionRequest pendingCam;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    prefs = getSharedPreferences("upd", MODE_PRIVATE);
    getWindow().setStatusBarColor(BG);
    getWindow().setNavigationBarColor(Color.parseColor("#120F15"));
    w = new WebView(this);
    WebSettings s = w.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setAllowFileAccess(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setTextZoom(100);
    w.setBackgroundColor(BG);
    w.setWebChromeClient(new WebChromeClient() {
      @Override public void onPermissionRequest(final PermissionRequest r) {
        runOnUiThread(() -> {
          if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) r.grant(r.getResources());
          else { pendingCam = r; requestPermissions(new String[]{Manifest.permission.CAMERA}, 21); }
        });
      }
    });
    w.addJavascriptInterface(new Bridge(), "Android");
    openDb();
    load();
    setContentView(w);
  }

  @Override public void onRequestPermissionsResult(int code, String[] p, int[] r) {
    if (code == 21 && pendingCam != null) {
      if (r.length > 0 && r[0] == PackageManager.PERMISSION_GRANTED) pendingCam.grant(pendingCam.getResources());
      else pendingCam.deny();
      pendingCam = null;
    }
  }

  @Override public void onBackPressed() { if (w.canGoBack()) w.goBack(); else super.onBackPressed(); }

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

  /* ---------- product base: SQLite file downloaded from the branch, read-only ---------- */
  File dbFile() { return new File(getFilesDir(), "products.db"); }
  synchronized void openDb() {
    try { if (dbFile().exists()) db = SQLiteDatabase.openDatabase(dbFile().getPath(), null, SQLiteDatabase.OPEN_READONLY | SQLiteDatabase.NO_LOCALIZED_COLLATORS); }
    catch (Exception e) { db = null; }
  }

  static final String COLS = "code,name,brand,pack_g,serving_g,kcal,p,f,c,sugar,fiber,salt,img,checked";
  static JSONObject row(Cursor c) throws Exception {
    JSONObject o = new JSONObject();
    for (int i = 0; i < c.getColumnCount(); i++) {
      if (c.isNull(i)) continue;
      int t = c.getType(i);
      if (t == Cursor.FIELD_TYPE_INTEGER) o.put(c.getColumnName(i), c.getLong(i));
      else if (t == Cursor.FIELD_TYPE_FLOAT) o.put(c.getColumnName(i), c.getDouble(i));
      else o.put(c.getColumnName(i), c.getString(i));
    }
    return o.put("src", "db");
  }

  void js(final String s) { runOnUiThread(() -> w.evaluateJavascript(s, null)); }

  void download() {
    File gz = new File(getFilesDir(), "products.db.gz"), tmp = new File(getFilesDir(), "products.tmp");
    try {
      HttpURLConnection c = (HttpURLConnection) new URL(RAW + "products.db.gz?t=" + System.currentTimeMillis()).openConnection();
      c.setConnectTimeout(15000);
      c.setReadTimeout(30000);
      if (c.getResponseCode() != 200) throw new Exception("HTTP " + c.getResponseCode());
      long total = c.getContentLengthLong(), got = 0;
      int last = -1;
      try (InputStream in = c.getInputStream(); FileOutputStream o = new FileOutputStream(gz)) {
        byte[] buf = new byte[65536];
        for (int n; (n = in.read(buf)) > 0; ) {
          o.write(buf, 0, n);
          got += n;
          int pct = total > 0 ? (int) (got * 95 / total) : 50;
          if (pct != last) { last = pct; js("window.onDb && window.onDb('progress'," + pct + ")"); }
        }
      }
      try (InputStream in = new GZIPInputStream(new FileInputStream(gz), 65536); FileOutputStream o = new FileOutputStream(tmp)) {
        byte[] buf = new byte[65536];
        for (int n; (n = in.read(buf)) > 0; ) o.write(buf, 0, n);
      }
      SQLiteDatabase check = SQLiteDatabase.openDatabase(tmp.getPath(), null, SQLiteDatabase.OPEN_READONLY);
      check.rawQuery("SELECT count(*) FROM products", null).close();
      check.close();
      synchronized (this) {
        if (db != null) db.close();
        db = null;
        if (!tmp.renameTo(dbFile())) throw new Exception("rename");
        openDb();
      }
      js("window.onDb && window.onDb('done',100)");
    } catch (Exception e) {
      js("window.onDb && window.onDb('error',0)");
    } finally {
      gz.delete();
      tmp.delete();
    }
  }

  static byte[] read(InputStream in) throws Exception {
    ByteArrayOutputStream out = new ByteArrayOutputStream();
    byte[] buf = new byte[16384];
    for (int n; (n = in.read(buf)) > 0; ) out.write(buf, 0, n);
    in.close();
    return out.toByteArray();
  }

  static byte[] get(String path) throws Exception {
    HttpURLConnection c = (HttpURLConnection) new URL(API + path + "?ref=" + BRANCH + "&t=" + System.currentTimeMillis()).openConnection();
    c.setConnectTimeout(10000);
    c.setReadTimeout(20000);
    c.setUseCaches(false);
    c.setRequestProperty("Accept", "application/vnd.github.raw");
    if (c.getResponseCode() != 200) throw new Exception("HTTP " + c.getResponseCode());
    return read(c.getInputStream());
  }

  // new app version: download inside the app and hand it to Android's installer (one system "Update" tap)
  void installApk(int ver) throws Exception {
    if (!getPackageManager().canRequestPackageInstalls()) {
      reply("allow");
      startActivity(new Intent(android.provider.Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName())));
      return;
    }
    reply("apkdl");
    HttpURLConnection c = (HttpURLConnection) new URL(RAW + "Eda.apk?t=" + System.currentTimeMillis()).openConnection();
    c.setConnectTimeout(15000);
    c.setReadTimeout(30000);
    if (c.getResponseCode() != 200) throw new Exception("HTTP " + c.getResponseCode());
    File tmp = new File(getCacheDir(), "Eda.tmp"), apk = new File(getCacheDir(), "Eda.apk");
    try (InputStream in = c.getInputStream(); FileOutputStream o = new FileOutputStream(tmp)) {
      byte[] buf = new byte[65536];
      for (int n; (n = in.read(buf)) > 0; ) o.write(buf, 0, n);
    }
    if (tmp.length() < 50000 || !tmp.renameTo(apk)) throw new Exception("bad apk");
    prefs.edit().putInt("pendingApk", ver).apply();
    Intent i = new Intent(Intent.ACTION_VIEW).setDataAndType(Uri.parse("content://com.eda.app.apk/Eda.apk"), "application/vnd.android.package-archive")
      .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
    startActivity(i);
  }

  void reply(String s) { js("window.onUpdate && window.onUpdate('" + s + "')"); }

  class Bridge {
    @JavascriptInterface public String dbInfo() {
      synchronized (MainActivity.this) {
        if (db == null) return "";
        try (Cursor c = db.rawQuery("SELECT k, v FROM meta", null)) {
          JSONObject o = new JSONObject();
          while (c.moveToNext()) o.put(c.getString(0), c.getString(1));
          return o.toString();
        } catch (Exception e) { return ""; }
      }
    }

    // user data is kept in app files too: survives app updates even if the WebView's localStorage gets lost
    File state(String key) { return new File(getFilesDir(), "state_" + key.replaceAll("[^a-z.]", "") + ".json"); }
    @JavascriptInterface public String load(String key) {
      try { File f = state(key); return f.exists() ? new String(read(new FileInputStream(f)), "UTF-8") : ""; } catch (Exception e) { return ""; }
    }
    @JavascriptInterface public synchronized void save(String key, String json) {
      try {
        File tmp = new File(getFilesDir(), "state.tmp");
        FileOutputStream o = new FileOutputStream(tmp);
        o.write(json.getBytes("UTF-8"));
        o.getFD().sync();
        o.close();
        if (!tmp.renameTo(state(key))) tmp.delete();
      } catch (Exception ignored) { }
    }

    // light / dark theme from settings: system bars follow the page
    @JavascriptInterface public void setBars(final boolean dark) {
      runOnUiThread(() -> {
        int bg = Color.parseColor(dark ? "#0B0A0D" : "#FFF4EE");
        getWindow().setStatusBarColor(bg);
        getWindow().setNavigationBarColor(dark ? Color.parseColor("#120F15") : Color.WHITE);
        getWindow().getDecorView().setSystemUiVisibility(dark ? 0 : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        w.setBackgroundColor(bg);
      });
    }

    // true once after the app was updated to a new version
    @JavascriptInterface public boolean justUpdated() {
      int p = prefs.getInt("pendingApk", 0);
      if (p == 0 || p > APK_VERSION) return false;
      prefs.edit().remove("pendingApk").apply();
      new File(getCacheDir(), "Eda.apk").delete();
      return true;
    }

    @JavascriptInterface public String vocab() {
      synchronized (MainActivity.this) {
        if (db == null) return "";
        StringBuilder b = new StringBuilder();
        try (Cursor c = db.rawQuery("SELECT term FROM vocab", null)) {
          while (c.moveToNext()) b.append(b.length() > 0 ? " " : "").append(c.getString(0));
        } catch (Exception e) { return ""; }
        return b.toString();
      }
    }

    @JavascriptInterface public void dbDownload() { new Thread(MainActivity.this::download).start(); }

    // EAN-13 and UPC-A of the same product differ by a leading zero
    @JavascriptInterface public String find(String code) {
      synchronized (MainActivity.this) {
        if (db == null || code == null) return "";
        String alt = code.startsWith("0") ? code.substring(1) : "0" + code;
        try (Cursor c = db.rawQuery("SELECT " + COLS + " FROM products WHERE code IN (?, ?) LIMIT 1", new String[]{code, alt})) {
          return c.moveToFirst() ? row(c).toString() : "";
        } catch (Exception e) { return ""; }
      }
    }

    // groups: [[word, translation, …], …] — every group must match, any word of a group is enough (all as prefixes)
    @JavascriptInterface public String search(String groupsJson) {
      synchronized (MainActivity.this) {
        if (db == null) return "[]";
        try {
          JSONArray g = new JSONArray(groupsJson);
          StringBuilder where = new StringBuilder();
          ArrayList<String> args = new ArrayList<>();
          for (int i = 0; i < g.length() && i < 6; i++) {
            JSONArray alts = g.getJSONArray(i);
            StringBuilder m = new StringBuilder();
            for (int j = 0; j < alts.length(); j++) {
              String t = alts.getString(j).replaceAll("[^a-z0-9а-я]", "");
              if (t.isEmpty()) continue;
              if (m.length() > 0) m.append(" OR ");
              m.append(t).append('*');
            }
            if (m.length() == 0) continue;
            where.append(where.length() == 0 ? "" : " AND ").append("rowid IN (SELECT docid FROM fts WHERE fts MATCH ?)");
            args.add(m.toString());
          }
          if (where.length() == 0) return "[]";
          JSONArray out = new JSONArray();
          try (Cursor c = db.rawQuery("SELECT " + COLS + " FROM products WHERE " + where + " ORDER BY sk DESC, pop DESC LIMIT 40", args.toArray(new String[0]))) {
            while (c.moveToNext()) out.put(row(c));
          }
          return out.toString();
        } catch (Exception e) { return "[]"; }
      }
    }

    @JavascriptInterface public void update(final String current) {
      new Thread(() -> {
        try {
          JSONObject v = new JSONObject(new String(get("version.json"), "UTF-8"));
          int cur = Integer.parseInt(current.trim());
          if (v.optInt("apk", 0) > APK_VERSION) installApk(v.optInt("apk"));
          else if (v.optInt("web", 0) > cur) {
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
