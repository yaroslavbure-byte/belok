package com.forma.app;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

// Shared state for the page bridge and the alarm receiver: steps per day, reminders, day summaries.
final class Store {
  static final String CH = "forma";
  static final int N_REMIND = 1, N_MORNING = 2, N_CARDIO = 3, N_HOLD = 4;

  static SharedPreferences sp(Context c) { return c.getSharedPreferences("forma", Context.MODE_PRIVATE); }
  static String day(long t) { return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date(t)); }
  static String today() { return day(System.currentTimeMillis()); }

  static JSONObject obj(Context c, String k) {
    try { return new JSONObject(sp(c).getString(k, "{}")); } catch (Exception e) { return new JSONObject(); }
  }
  static void put(Context c, String k, JSONObject o) { sp(c).edit().putString(k, o.toString()).apply(); }

  // TYPE_STEP_COUNTER is a running total since boot: add the difference since the last reading to today
  static synchronized void steps(Context c, float total) {
    SharedPreferences p = sp(c);
    float last = p.getFloat("lastTotal", -1);
    float delta = last < 0 ? 0 : total >= last ? total - last : total; // smaller value = phone rebooted
    JSONObject m = obj(c, "steps");
    String d = today();
    try { m.put(d, m.optInt(d, 0) + Math.round(delta)); } catch (Exception ignored) { }
    put(c, "steps", m);
    p.edit().putFloat("lastTotal", total).apply();
  }

  static void channel(Context c) {
    NotificationManager nm = c.getSystemService(NotificationManager.class);
    NotificationChannel ch = new NotificationChannel(CH, "Форма", NotificationManager.IMPORTANCE_HIGH);
    ch.setDescription("Итоги дня и напоминания");
    nm.createNotificationChannel(ch);
  }

  static PendingIntent openApp(Context c) {
    Intent i = new Intent(c, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
    return PendingIntent.getActivity(c, 0, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
  }

  static PendingIntent alarm(Context c, String action) {
    Intent i = new Intent(c, AlarmReceiver.class).setAction(action);
    return PendingIntent.getBroadcast(c, action.hashCode(), i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
  }

  static long next(int h, int m) {
    Calendar k = Calendar.getInstance();
    k.set(Calendar.HOUR_OF_DAY, h); k.set(Calendar.MINUTE, m); k.set(Calendar.SECOND, 0);
    if (k.getTimeInMillis() <= System.currentTimeMillis() + 1000) k.add(Calendar.DAY_OF_MONTH, 1);
    return k.getTimeInMillis();
  }

  static void at(Context c, String action, long t) {
    c.getSystemService(AlarmManager.class).setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, alarm(c, action));
  }

  // (re)plan every alarm from the saved settings; safe to call any time
  static void schedule(Context c) {
    JSONObject r = obj(c, "reminders");
    at(c, AlarmReceiver.SNAP, next(23, 55));
    if (r.optBoolean("morning", true)) at(c, AlarmReceiver.MORNING, next(8, 0));
    else c.getSystemService(AlarmManager.class).cancel(alarm(c, AlarmReceiver.MORNING));
    cardio(c, r);
    hold(c, r);
    JSONArray kinds = r.optJSONArray("kinds");
    if (kinds == null || kinds.length() == 0) {
      c.getSystemService(AlarmManager.class).cancel(alarm(c, AlarmReceiver.REMIND)); cancel(c, N_REMIND); return;
    }
    String[] hm = r.optString("time", "20:00").split(":");
    int h = Integer.parseInt(hm[0]), m = Integer.parseInt(hm[1]);
    Calendar now = Calendar.getInstance();
    boolean past = now.get(Calendar.HOUR_OF_DAY) * 60 + now.get(Calendar.MINUTE) >= h * 60 + m;
    // reminder time already passed today and something is still missing: start nagging right away
    if (past && missing(c).length() > 0 && now.get(Calendar.HOUR_OF_DAY) < 23) at(c, AlarmReceiver.REMIND, System.currentTimeMillis() + 60 * 1000);
    else { at(c, AlarmReceiver.REMIND, next(h, m)); if (missing(c).length() == 0) cancel(c, N_REMIND); }
  }

  static boolean done(Context c, String kind) {
    JSONArray t = obj(c, "taken").optJSONArray(today());
    if (t != null) for (int i = 0; i < t.length(); i++) if (kind.equals(t.optString(i))) return true;
    return false;
  }
  static boolean cardioDone(Context c) { return done(c, "cardio"); }

  // daily check-in not pressed: ping at 21:30, again at 23:00; once pressed, wait for tomorrow
  static void hold(Context c, JSONObject r) {
    AlarmManager am = c.getSystemService(AlarmManager.class);
    if (!r.optBoolean("hold", false)) { am.cancel(alarm(c, AlarmReceiver.HOLD)); cancel(c, N_HOLD); return; }
    long first = next(21, 30), second = next(23, 0);
    if (done(c, "mark")) { cancel(c, N_HOLD); at(c, AlarmReceiver.HOLD, first); return; }
    at(c, AlarmReceiver.HOLD, Math.min(first, second));
  }

  // no ride today: ping at the chosen time and once more at 21:00; a logged ride cancels it
  static void cardio(Context c, JSONObject r) {
    AlarmManager am = c.getSystemService(AlarmManager.class);
    if (!r.optBoolean("cardio", true)) { am.cancel(alarm(c, AlarmReceiver.CARDIO)); cancel(c, N_CARDIO); return; }
    String[] hm = r.optString("cardioTime", "19:00").split(":");
    int h = Integer.parseInt(hm[0]), m = Integer.parseInt(hm[1]);
    long first = next(h, m);
    if (cardioDone(c)) { cancel(c, N_CARDIO); at(c, AlarmReceiver.CARDIO, first); return; }
    Calendar now = Calendar.getInstance();
    boolean pastFirst = now.get(Calendar.HOUR_OF_DAY) * 60 + now.get(Calendar.MINUTE) >= h * 60 + m;
    long second = next(21, 0);
    at(c, AlarmReceiver.CARDIO, pastFirst && h < 21 && second < first ? second : first);
  }

  // reminder kinds still not taken today
  static JSONArray missing(Context c) {
    JSONObject r = obj(c, "reminders");
    JSONArray kinds = r.optJSONArray("kinds"), out = new JSONArray();
    if (kinds == null) return out;
    JSONArray taken = obj(c, "taken").optJSONArray(today());
    for (int i = 0; i < kinds.length(); i++) {
      String k = kinds.optString(i); boolean got = false;
      if (taken != null) for (int j = 0; j < taken.length(); j++) if (k.equals(taken.optString(j))) got = true;
      if (!got) out.put(k);
    }
    return out;
  }

  static String names(JSONArray kinds) {
    StringBuilder b = new StringBuilder();
    for (int i = 0; i < kinds.length(); i++) {
      String k = kinds.optString(i);
      if (b.length() > 0) b.append(", ");
      b.append(k.equals("creatine") ? "креатин" : k.equals("pills") ? "таблетки" : k.equals("pre") ? "предтрен" : "энергетик");
    }
    return b.toString();
  }

  static void notify(Context c, int id, String title, String text, boolean sticky, Notification.Action action) {
    channel(c);
    Notification.Builder b = new Notification.Builder(c, CH)
      .setSmallIcon(R.drawable.ic_stat).setContentTitle(title).setContentText(text)
      .setStyle(new Notification.BigTextStyle().bigText(text))
      .setContentIntent(openApp(c)).setAutoCancel(!sticky).setOngoing(sticky).setColor(0xFFE0569A);
    if (action != null) b.addAction(action);
    try { c.getSystemService(NotificationManager.class).notify(id, b.build()); } catch (SecurityException ignored) { }
  }

  static void cancel(Context c, int id) { c.getSystemService(NotificationManager.class).cancel(id); }
}
