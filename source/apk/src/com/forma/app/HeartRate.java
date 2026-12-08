package com.forma.app;
import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothGatt;
import android.bluetooth.BluetoothGattCallback;
import android.bluetooth.BluetoothGattCharacteristic;
import android.bluetooth.BluetoothGattDescriptor;
import android.bluetooth.BluetoothManager;
import android.bluetooth.BluetoothProfile;
import android.bluetooth.le.ScanCallback;
import android.bluetooth.le.ScanFilter;
import android.bluetooth.le.ScanResult;
import android.bluetooth.le.ScanSettings;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.ParcelUuid;
import android.view.WindowManager;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.UUID;
import org.json.JSONObject;

/* Live heart rate from any Bluetooth LE heart-rate sensor (standard service 0x180D):
   a Garmin watch in "Broadcast Heart Rate" mode, a Polar / Garmin chest strap.
   Samples are kept here (not in the page), so a locked screen does not lose the workout. */
@SuppressLint("MissingPermission")
class HeartRate {
  static final UUID SERVICE = UUID.fromString("0000180d-0000-1000-8000-00805f9b34fb");
  static final UUID MEASURE = UUID.fromString("00002a37-0000-1000-8000-00805f9b34fb");
  static final UUID CCCD = UUID.fromString("00002902-0000-1000-8000-00805f9b34fb");
  final Activity a;
  final Js js;
  BluetoothGatt gatt;
  ScanCallback scan;
  final HashSet<String> seen = new HashSet<>();
  int bpm = 0;
  long startMs = 0;
  final ArrayList<int[]> samples = new ArrayList<>();  // [seconds since start, bpm]
  interface Js { void send(String json); }

  HeartRate(Activity a, Js js) { this.a = a; this.js = js; }

  static String[] perms() {
    return Build.VERSION.SDK_INT >= 31 ? new String[]{Manifest.permission.BLUETOOTH_SCAN, Manifest.permission.BLUETOOTH_CONNECT}
      : new String[]{Manifest.permission.ACCESS_FINE_LOCATION};
  }
  boolean allowed() {
    for (String p : perms()) if (a.checkSelfPermission(p) != PackageManager.PERMISSION_GRANTED) return false;
    return true;
  }
  BluetoothAdapter adapter() { BluetoothManager m = a.getSystemService(BluetoothManager.class); return m == null ? null : m.getAdapter(); }

  void event(String type, Object... kv) {
    try {
      JSONObject o = new JSONObject().put("type", type);
      for (int i = 0; i + 1 < kv.length; i += 2) o.put((String) kv[i], kv[i + 1]);
      js.send(o.toString());
    } catch (Exception ignored) { }
  }

  void scan() {
    if (!allowed()) { a.requestPermissions(perms(), 31); return; }
    BluetoothAdapter ad = adapter();
    if (ad == null || !ad.isEnabled()) { event("error", "msg", "bluetooth"); return; }
    stopScan();
    seen.clear();
    scan = new ScanCallback() {
      @Override public void onScanResult(int t, ScanResult r) {
        BluetoothDevice d = r.getDevice();
        if (seen.add(d.getAddress())) event("found", "addr", d.getAddress(), "name", d.getName() == null ? "Пульсометр" : d.getName());
      }
      @Override public void onScanFailed(int code) { event("error", "msg", "scan " + code); }
    };
    ad.getBluetoothLeScanner().startScan(Collections.singletonList(new ScanFilter.Builder().setServiceUuid(new ParcelUuid(SERVICE)).build()),
      new ScanSettings.Builder().setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY).build(), scan);
    event("scanning");
    a.getWindow().getDecorView().postDelayed(this::stopScan, 20000);
  }

  void stopScan() {
    BluetoothAdapter ad = adapter();
    if (scan != null && ad != null && ad.isEnabled() && allowed()) ad.getBluetoothLeScanner().stopScan(scan);
    scan = null;
  }

  void connect(String addr) {
    if (!allowed()) { a.requestPermissions(perms(), 31); return; }
    BluetoothAdapter ad = adapter();
    if (ad == null || addr == null || addr.isEmpty()) return;
    stopScan();
    disconnect();
    Store.sp(a).edit().putString("hrAddr", addr).apply();
    event("connecting");
    gatt = ad.getRemoteDevice(addr).connectGatt(a, true, new BluetoothGattCallback() {
      @Override public void onConnectionStateChange(BluetoothGatt g, int status, int state) {
        if (state == BluetoothProfile.STATE_CONNECTED) g.discoverServices();
        else if (state == BluetoothProfile.STATE_DISCONNECTED) { bpm = 0; event("lost"); }  // autoConnect=true brings it back
      }
      @Override public void onServicesDiscovered(BluetoothGatt g, int status) {
        BluetoothGattCharacteristic c = g.getService(SERVICE) == null ? null : g.getService(SERVICE).getCharacteristic(MEASURE);
        if (c == null) { event("error", "msg", "no hr"); return; }
        g.setCharacteristicNotification(c, true);
        BluetoothGattDescriptor d = c.getDescriptor(CCCD);
        d.setValue(BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE);
        g.writeDescriptor(d);
        event("connected", "name", g.getDevice().getName() == null ? "Пульсометр" : g.getDevice().getName());
      }
      @Override public void onCharacteristicChanged(BluetoothGatt g, BluetoothGattCharacteristic c) {
        byte[] v = c.getValue();
        if (v == null || v.length < 2) return;
        // Heart Rate Measurement: flags bit 0 → 16-bit value, else 8-bit
        int hr = (v[0] & 1) != 0 && v.length >= 3 ? (v[1] & 0xff) | ((v[2] & 0xff) << 8) : v[1] & 0xff;
        if (hr < 30 || hr > 230) return;
        bpm = hr;
        synchronized (samples) { if (startMs > 0) samples.add(new int[]{(int) ((System.currentTimeMillis() - startMs) / 1000), hr}); }
        event("hr", "bpm", hr);
      }
    });
  }

  void connectLast() { String addr = Store.sp(a).getString("hrAddr", ""); if (!addr.isEmpty()) connect(addr); }

  void disconnect() { if (gatt != null) { gatt.disconnect(); gatt.close(); gatt = null; } bpm = 0; }

  void start() {
    synchronized (samples) { samples.clear(); startMs = System.currentTimeMillis(); }
    a.runOnUiThread(() -> a.getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON));
  }

  // per-minute average pulse of the workout so far; stop=true ends it
  String summary(boolean stop) {
    try {
      JSONObject o = new JSONObject();
      long now = System.currentTimeMillis();
      int sec = startMs > 0 ? (int) ((now - startMs) / 1000) : 0;
      org.json.JSONArray mins = new org.json.JSONArray();
      synchronized (samples) {
        int n = sec / 60 + 1;
        long[] sum = new long[n]; int[] cnt = new int[n];
        for (int[] s : samples) { int m = Math.min(n - 1, s[0] / 60); sum[m] += s[1]; cnt[m]++; }
        for (int i = 0; i < n; i++) mins.put(cnt[i] > 0 ? (int) (sum[i] / cnt[i]) : 0);
        if (stop) { startMs = 0; samples.clear(); }
      }
      if (stop) a.runOnUiThread(() -> a.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON));
      return o.put("sec", sec).put("mins", mins).put("bpm", bpm).put("running", startMs > 0).toString();
    } catch (Exception e) { return "{}"; }
  }
}
