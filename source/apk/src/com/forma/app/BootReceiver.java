package com.forma.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

// alarms do not survive a reboot; only this receiver is exported, for the system BOOT_COMPLETED broadcast
public class BootReceiver extends BroadcastReceiver {
  @Override public void onReceive(Context c, Intent i) {
    if (Intent.ACTION_BOOT_COMPLETED.equals(i.getAction())) Store.schedule(c);
  }
}
