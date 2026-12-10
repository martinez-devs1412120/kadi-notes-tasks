package expo.modules.kadialarm

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

data class PendingAlarmAction(
  val action: String,
  val taskId: String?,
  val date: String?,
  val stage: String?,
  val snoozeAt: Long?,
) {
  fun toJson(): JSONObject = JSONObject().apply {
    put("action", action)
    taskId?.let { put("taskId", it) }
    date?.let { put("date", it) }
    stage?.let { put("stage", it) }
    snoozeAt?.let { put("snoozeAt", it) }
  }

  fun toMap(): Map<String, Any?> = linkedMapOf(
    "action" to action,
    "taskId" to taskId,
    "date" to date,
    "stage" to stage,
    "snoozeAt" to snoozeAt,
  )

  companion object {
    fun fromJson(json: JSONObject): PendingAlarmAction? {
      val action = json.optString("action", "").takeIf { it.isNotEmpty() } ?: return null
      return PendingAlarmAction(
        action = action,
        taskId = json.stringOrNull("taskId"),
        date = json.stringOrNull("date"),
        stage = json.stringOrNull("stage"),
        snoozeAt = if (json.has("snoozeAt") && !json.isNull("snoozeAt")) json.optLong("snoozeAt") else null,
      )
    }

    private fun JSONObject.stringOrNull(key: String): String? {
      if (!has(key) || isNull(key)) return null
      return optString(key).takeIf { it.isNotEmpty() }
    }
  }
}

/**
 * Native-side copy of the alarm plan so alarms survive process death, device
 * reboots and APK updates without waiting for the JS bundle to start.
 */
object AlarmStore {
  private const val PREFS = "kadi_alarm_native"
  private const val KEY_SCHEDULED = "scheduled_alarms"
  private const val KEY_ACTIVE = "active_alarm"
  private const val KEY_PENDING_ACTION = "pending_action"

  private fun prefs(context: Context) =
    context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

  @Synchronized
  fun scheduled(context: Context): List<AlarmSpec> {
    val raw = prefs(context).getString(KEY_SCHEDULED, null) ?: return emptyList()
    return try {
      val array = JSONArray(raw)
      buildList {
        for (index in 0 until array.length()) {
          val item = array.optJSONObject(index) ?: continue
          AlarmSpec.fromJson(item)?.let { add(it) }
        }
      }
    } catch (_: Exception) {
      emptyList()
    }
  }

  @Synchronized
  fun setScheduled(context: Context, alarms: List<AlarmSpec>) {
    val array = JSONArray()
    alarms.forEach { array.put(it.toJson()) }
    prefs(context).edit().putString(KEY_SCHEDULED, array.toString()).apply()
  }

  @Synchronized
  fun addScheduled(context: Context, alarm: AlarmSpec) {
    val next = scheduled(context).filterNot { it.id == alarm.id } + alarm
    setScheduled(context, next)
  }

  @Synchronized
  fun removeScheduled(context: Context, id: String) {
    val next = scheduled(context).filterNot { it.id == id }
    setScheduled(context, next)
  }

  @Synchronized
  fun active(context: Context): AlarmSpec? {
    val raw = prefs(context).getString(KEY_ACTIVE, null) ?: return null
    return try {
      AlarmSpec.fromJson(JSONObject(raw))
    } catch (_: Exception) {
      null
    }
  }

  @Synchronized
  fun setActive(context: Context, alarm: AlarmSpec) {
    prefs(context).edit().putString(KEY_ACTIVE, alarm.toJson().toString()).apply()
  }

  @Synchronized
  fun clearActive(context: Context) {
    prefs(context).edit().remove(KEY_ACTIVE).apply()
  }

  @Synchronized
  fun setPendingAction(context: Context, action: PendingAlarmAction) {
    prefs(context).edit().putString(KEY_PENDING_ACTION, action.toJson().toString()).apply()
  }

  @Synchronized
  fun consumePendingAction(context: Context): PendingAlarmAction? {
    val raw = prefs(context).getString(KEY_PENDING_ACTION, null) ?: return null
    prefs(context).edit().remove(KEY_PENDING_ACTION).apply()
    return try {
      PendingAlarmAction.fromJson(JSONObject(raw))
    } catch (_: Exception) {
      null
    }
  }
}
