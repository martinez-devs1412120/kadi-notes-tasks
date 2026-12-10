package expo.modules.kadialarm

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.os.Build
import android.util.Log
import androidx.core.app.NotificationCompat

/**
 * The ongoing alarm notification. Its full-screen intent is what makes Android
 * launch Kadi over the lock screen while the service keeps ringing.
 */
object AlarmNotifier {
  const val CHANNEL_ID = "kadi-native-alarm"
  const val NOTIFICATION_ID = 74110
  private const val FALLBACK_ID = 74111
  private const val TAG = "KadiAlarm"

  fun ensureChannel(context: Context) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val manager = context.getSystemService(NotificationManager::class.java) ?: return
    if (manager.getNotificationChannel(CHANNEL_ID) != null) return
    val channel = NotificationChannel(
      CHANNEL_ID,
      "Task alarms",
      NotificationManager.IMPORTANCE_HIGH,
    ).apply {
      description = "Full-screen task alarms that keep ringing until done"
      lockscreenVisibility = Notification.VISIBILITY_PUBLIC
      setSound(null, null)
      enableVibration(false)
      enableLights(true)
      lightColor = Color.parseColor("#DDA826")
      setShowBadge(true)
    }
    manager.createNotificationChannel(channel)
  }

  fun build(context: Context, spec: AlarmSpec, ongoing: Boolean): Notification {
    ensureChannel(context)
    val openPending = openPendingIntent(context, spec)
    val builder = NotificationCompat.Builder(context, CHANNEL_ID)
      .setSmallIcon(R.drawable.ic_kadi_alarm)
      .setContentTitle(spec.title.ifBlank { "Task alarm" })
      .setContentText(spec.body)
      .setSubText("Kadi alarm")
      .setStyle(NotificationCompat.BigTextStyle().bigText(spec.body))
      .setCategory(NotificationCompat.CATEGORY_ALARM)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setPriority(NotificationCompat.PRIORITY_MAX)
      .setOngoing(ongoing)
      .setAutoCancel(!ongoing)
      .setOnlyAlertOnce(true)
      .setDefaults(0)
      .setShowWhen(true)
      .setWhen(System.currentTimeMillis())
      .setColor(Color.parseColor("#DDA826"))
      .addAction(0, "Done", actionPendingIntent(context, spec, AlarmReceiver.ACTION_DONE))
      .addAction(0, "Snooze 5m", actionPendingIntent(context, spec, AlarmReceiver.ACTION_SNOOZE))

    if (openPending != null) {
      builder.setContentIntent(openPending)
      builder.setFullScreenIntent(openPending, true)
    }
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      builder.setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
    }
    return builder.build()
  }

  fun post(context: Context, spec: AlarmSpec, ongoing: Boolean) {
    try {
      val manager = context.getSystemService(NotificationManager::class.java) ?: return
      manager.notify(if (ongoing) NOTIFICATION_ID else FALLBACK_ID, build(context, spec, ongoing))
    } catch (error: Exception) {
      Log.w(TAG, "Could not post alarm notification", error)
    }
  }

  fun cancel(context: Context) {
    try {
      val manager = context.getSystemService(NotificationManager::class.java) ?: return
      manager.cancel(NOTIFICATION_ID)
      manager.cancel(FALLBACK_ID)
    } catch (_: Exception) {
      /* the notification may already be gone */
    }
  }

  fun openAppIntent(context: Context, spec: AlarmSpec?): Intent? {
    val intent = context.packageManager.getLaunchIntentForPackage(context.packageName) ?: return null
    intent.addFlags(
      Intent.FLAG_ACTIVITY_NEW_TASK or
        Intent.FLAG_ACTIVITY_CLEAR_TOP or
        Intent.FLAG_ACTIVITY_SINGLE_TOP,
    )
    intent.putExtra("kadiOpenAlarm", true)
    spec?.let {
      intent.putExtra("kadiAlarmId", it.id)
      it.taskId?.let { taskId -> intent.putExtra("kadiTaskId", taskId) }
      it.date?.let { date -> intent.putExtra("kadiDate", date) }
    }
    return intent
  }

  private fun openPendingIntent(context: Context, spec: AlarmSpec): PendingIntent? {
    val intent = openAppIntent(context, spec) ?: return null
    return PendingIntent.getActivity(
      context,
      8100 + spec.id.hashCode(),
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
  }

  private fun actionPendingIntent(context: Context, spec: AlarmSpec, action: String): PendingIntent {
    val intent = Intent(context, AlarmReceiver::class.java).apply {
      this.action = action
      putExtra(AlarmReceiver.EXTRA_ALARM, spec.toJson().toString())
    }
    val requestCode = when (action) {
      AlarmReceiver.ACTION_DONE -> 8200
      else -> 8300
    } + spec.id.hashCode()
    return PendingIntent.getBroadcast(
      context,
      requestCode,
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
  }
}
