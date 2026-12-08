package com.forma.app;

import android.app.Notification;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.graphics.drawable.Icon;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import java.util.Calendar;
import org.json.JSONArray;
import org.json.JSONObject;

public class AlarmReceiver extends BroadcastReceiver {
  static final String SNAP = "com.forma.app.SNAP", MORNING = "com.forma.app.MORNING",
    REMIND = "com.forma.app.REMIND", TAKEN = "com.forma.app.TAKEN", CARDIO = "com.forma.app.CARDIO",
    HOLD = "com.forma.app.HOLD";

  @Override public void onReceive(Context c, Intent i) {
    String a = i.getAction() == null ? "" : i.getAction();
    switch (a) {
      case SNAP: snapshot(c); Store.at(c, SNAP, Store.next(23, 55)); break;
      case MORNING: morning(c); Store.at(c, MORNING, Store.next(8, 0)); break;
      case REMIND: remind(c); break;
      case TAKEN: taken(c); break;
      case CARDIO:
        if (!Store.cardioDone(c)) Store.notify(c, Store.N_CARDIO, "Кардио сегодня ещё не было 🚴", "30 минут на велике — и минус ~350 ккал. Засчитай заезд в приложении.", false, null);
        Store.schedule(c); break;
      case HOLD:
        if (!Store.done(c, "mark")) Store.notify(c, Store.N_HOLD, "Форма", "Ты забыл зажать эту кнопку", false, null);
        Store.schedule(c); break;
      default: break;
    }
  }

  // read the step counter once so steps walked before midnight stay on the right day
  void snapshot(Context c) {
    SensorManager sm = c.getSystemService(SensorManager.class);
    Sensor s = sm == null ? null : sm.getDefaultSensor(Sensor.TYPE_STEP_COUNTER);
    if (s == null || !MainActivity.stepsAllowed(c)) return;
    final PendingResult done = goAsync();
    sm.registerListener(new SensorEventListener() {
      @Override public void onSensorChanged(SensorEvent e) {
        Store.steps(c, e.values[0]); sm.unregisterListener(this); done.finish();
      }
      @Override public void onAccuracyChanged(Sensor x, int y) { }
    }, s, SensorManager.SENSOR_DELAY_NORMAL);
  }

  static void morning(Context c) {
    Calendar k = Calendar.getInstance(); k.add(Calendar.DAY_OF_MONTH, -1);
    JSONObject s = Store.obj(c, "summaries").optJSONObject(Store.day(k.getTimeInMillis()));
    if (s == null) Store.notify(c, Store.N_MORNING, "Вчера без записей 😔", "Ничего не отмечено. Сегодня новый день — начни хотя бы с 10 минут на велике.", false, null);
    else Store.notify(c, Store.N_MORNING, s.optString("title"), s.optString("text"), false, null);
  }

  static void remind(Context c) {
    JSONArray miss = Store.missing(c);
    if (miss.length() == 0) { Store.cancel(c, Store.N_REMIND); return; }
    Intent t = new Intent(c, AlarmReceiver.class).setAction(TAKEN);
    PendingIntent pi = PendingIntent.getBroadcast(c, 7, t, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    Notification.Action act = new Notification.Action.Builder(Icon.createWithResource(c, R.drawable.ic_stat), "Выпил ✓", pi).build();
    Store.notify(c, Store.N_REMIND, "Не забудь: " + Store.names(miss), "Отметь, когда выпьешь — напоминание не исчезнет, пока не отметишь.", true, act);
    Calendar k = Calendar.getInstance();
    if (k.get(Calendar.HOUR_OF_DAY) < 23) Store.at(c, REMIND, System.currentTimeMillis() + 30 * 60 * 1000); // nag every 30 min
    else Store.schedule(c);
  }

  // "Выпил ✓" on the notification: mark as taken here; the page adds the entries when it opens
  static void taken(Context c) {
    JSONArray miss = Store.missing(c);
    try {
      JSONObject tk = Store.obj(c, "taken"), pend = Store.obj(c, "pending");
      String d = Store.today();
      JSONArray a = tk.optJSONArray(d) == null ? new JSONArray() : tk.optJSONArray(d);
      JSONArray b = pend.optJSONArray(d) == null ? new JSONArray() : pend.optJSONArray(d);
      for (int i = 0; i < miss.length(); i++) { a.put(miss.optString(i)); b.put(miss.optString(i)); }
      tk.put(d, a); pend.put(d, b);
      Store.put(c, "taken", tk); Store.put(c, "pending", pend);
    } catch (Exception ignored) { }
    Store.cancel(c, Store.N_REMIND);
    Store.schedule(c);
  }
}
