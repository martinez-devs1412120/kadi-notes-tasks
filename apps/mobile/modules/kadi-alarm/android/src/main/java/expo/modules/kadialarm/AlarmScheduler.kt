package expo.modules.kadialarm

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import android.util.Log

/**
 * Schedules alarms with AlarmManager. `setAlarmClock` is used when exact-alarm
 * access is available so the OS wakes the device and shows the alarm icon;
 * otherwise we degrade to an inexact wake-up and the notification fallback.
 */
object AlarmScheduler {
  private const val TAG = "KadiAlarm"

  fun scheduleAll(context: Context, alarms: List<AlarmSpec>): Int {
    cancelAll(context)
    val now = System.currentTimeMillis()
    val future = alarms.filter { it.fireAt > now }.sortedBy { it.fireAt }
    val accepted = mutableListOf<AlarmSpec>()
    for (alarm in future) {
      if (scheduleInternal(context, alarm)) accepted.add(alarm)
    }
    AlarmStore.setScheduled(context, accepted)
    return accepted.size
  }

  fun scheduleOne(context: Context, alarm: AlarmSpec): Boolean {
    if (alarm.fireAt <= System.currentTimeMillis()) return false
    val ok = scheduleInternal(context, alarm)
    if (ok) AlarmStore.addScheduled(context, alarm)
    return ok
  }

  fun cancelAll(context: Context) {
    val scheduled = AlarmStore.scheduled(context)
    for (alarm in scheduled) {
      try {
        alarmManager(context).cancel(pendingIntent(context, alarm))
      } catch (_: Exception) {
        /* the PendingIntent may already be gone */
      }
    }
    AlarmStore.setScheduled(context, emptyList())
  }

  /** Restore pending alarms after a reboot, time change or APK update. */
  fun rescheduleAll(context: Context) {
    val now = System.currentTimeMillis()
    val future = AlarmStore.scheduled(context).filter { it.fireAt > now }
    cancelAll(context)
    val accepted = mutableListOf<AlarmSpec>()
    for (alarm in future) {
      if (scheduleInternal(context, alarm)) accepted.add(alarm)
    }
    AlarmStore.setScheduled(context, accepted)
  }

  private fun scheduleInternal(context: Context, alarm: AlarmSpec): Boolean {
    val manager = alarmManager(context)
    val operation = pendingIntent(context, alarm)
    return try {
      val canBeExact = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || manager.canScheduleExactAlarms()
      if (canBeExact) {
        val showIntent = notificationOpenIntent(context)
        manager.setAlarmClock(AlarmManager.AlarmClockInfo(alarm.fireAt, showIntent), operation)
      } else {
        Log.w(TAG, "Exact alarm access denied; scheduling ${alarm.id} inexactly")
        manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, alarm.fireAt, operation)
      }
      true
    } catch (error: SecurityException) {
      Log.w(TAG, "Falling back to inexact alarm for ${alarm.id}", error)
      try {
        manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, alarm.fireAt, operation)
        true
      } catch (fallbackError: Exception) {
        Log.e(TAG, "Could not schedule alarm ${alarm.id}", fallbackError)
        false
      }
    } catch (error: Exception) {
      Log.e(TAG, "Could not schedule alarm ${alarm.id}", error)
      false
    }
  }

  private fun alarmManager(context: Context): AlarmManager =
    context.getSystemService(AlarmManager::class.java)

  private fun notificationOpenIntent(context: Context): PendingIntent? {
    val launch = AlarmNotifier.openAppIntent(context, null) ?: return null
    return PendingIntent.getActivity(
      context,
      9001,
      launch,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
  }

  private fun pendingIntent(context: Context, alarm: AlarmSpec): PendingIntent {
    val intent = Intent(context, AlarmReceiver::class.java).apply {
      action = AlarmReceiver.ACTION_FIRE
      putExtra(AlarmReceiver.EXTRA_ALARM, alarm.toJson().toString())
    }
    return PendingIntent.getBroadcast(
      context,
      alarm.id.hashCode(),
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
  }
}
