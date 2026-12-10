package expo.modules.kadialarm

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/**
 * Restores future alarms after a reboot, a manual clock change or an APK
 * update. It never starts the alarm service itself: Android 15 forbids
 * mediaPlayback foreground services from BOOT_COMPLETED receivers.
 */
class BootReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    when (intent.action) {
      Intent.ACTION_BOOT_COMPLETED,
      Intent.ACTION_MY_PACKAGE_REPLACED -> {
        AlarmRuntime.reset()
        AlarmStore.clearActive(context)
        AlarmScheduler.rescheduleAll(context)
      }

      Intent.ACTION_TIME_CHANGED,
      Intent.ACTION_TIMEZONE_CHANGED -> AlarmScheduler.rescheduleAll(context)
    }
  }
}
