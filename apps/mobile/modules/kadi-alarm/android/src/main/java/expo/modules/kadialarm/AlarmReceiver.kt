package expo.modules.kadialarm

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log
import org.json.JSONObject

class AlarmReceiver : BroadcastReceiver() {
  companion object {
    const val ACTION_FIRE = "expo.modules.kadialarm.FIRE"
    const val ACTION_DONE = "expo.modules.kadialarm.DONE"
    const val ACTION_SNOOZE = "expo.modules.kadialarm.SNOOZE"
    const val EXTRA_ALARM = "alarm"
    const val SNOOZE_MS = 5 * 60_000L
    private const val TAG = "KadiAlarm"
  }

  override fun onReceive(context: Context, intent: Intent) {
    val action = intent.action ?: return
    val spec = intent.getStringExtra(EXTRA_ALARM)?.let { raw ->
      try {
        AlarmSpec.fromJson(JSONObject(raw))
      } catch (_: Exception) {
        null
      }
    }

    when (action) {
      ACTION_FIRE -> {
        if (spec == null) return
        AlarmStore.removeScheduled(context, spec.id)
        try {
          AlarmService.start(context, spec)
        } catch (error: Exception) {
          // Background foreground-service starts can be denied (for example
          // when exact-alarm access is missing). Keep the alarm visible even
          // if the OS refuses the service.
          Log.w(TAG, "Alarm service could not start", error)
          AlarmNotifier.post(context, spec, ongoing = false)
        }
      }

      ACTION_DONE -> {
        AlarmService.stopNow(context)
        if (spec != null) {
          AlarmStore.setPendingAction(
            context,
            PendingAlarmAction(
              action = "done",
              taskId = spec.taskId,
              date = spec.date,
              stage = spec.stage,
              snoozeAt = null,
            ),
          )
          AlarmRuntime.notifyPendingAction()
        }
        AlarmNotifier.cancel(context)
        launchApp(context, spec)
      }

      ACTION_SNOOZE -> {
        AlarmService.stopNow(context)
        if (spec != null) {
          val snoozeAt = System.currentTimeMillis() + SNOOZE_MS
          val snoozed = spec.copy(
            id = "${spec.id}-snooze-$snoozeAt",
            stage = "snooze",
            fireAt = snoozeAt,
          )
          AlarmScheduler.scheduleOne(context, snoozed)
          AlarmStore.setPendingAction(
            context,
            PendingAlarmAction(
              action = "snooze",
              taskId = spec.taskId,
              date = spec.date,
              stage = "snooze",
              snoozeAt = snoozeAt,
            ),
          )
          AlarmRuntime.notifyPendingAction()
        }
        AlarmNotifier.cancel(context)
        launchApp(context, spec)
      }
    }
  }

  /**
   * Notification actions are a documented background-activity-launch
   * exemption, so tapping Done/Snooze brings Kadi forward to apply the state
   * change. If an OEM blocks it, the pending action is still persisted and
   * applied the next time Kadi opens.
   */
  private fun launchApp(context: Context, spec: AlarmSpec?) {
    try {
      val intent = AlarmNotifier.openAppIntent(context, spec) ?: return
      context.startActivity(intent)
    } catch (error: Exception) {
      Log.w(TAG, "Could not open Kadi from alarm action", error)
    }
  }
}
