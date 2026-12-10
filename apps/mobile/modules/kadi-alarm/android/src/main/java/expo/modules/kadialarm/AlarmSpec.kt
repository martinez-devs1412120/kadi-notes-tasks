package expo.modules.kadialarm

import org.json.JSONObject

/**
 * One native Android alarm. This is the small, serializable subset the alarm
 * service needs while JS is not running.
 */
data class AlarmSpec(
  val id: String,
  val taskId: String?,
  val date: String?,
  val stage: String,
  val fireAt: Long,
  val title: String,
  val body: String,
  val sound: Boolean,
  val soundUri: String?,
  val tone: String?,
  val vibration: String?,
) {
  fun toneResource(): Int = when (tone) {
    "chime" -> R.raw.alarm_chime
    "pulse" -> R.raw.alarm_pulse
    else -> R.raw.alarm_classic
  }

  fun toJson(): JSONObject = JSONObject().apply {
    put("id", id)
    taskId?.let { put("taskId", it) }
    date?.let { put("date", it) }
    put("stage", stage)
    put("fireAt", fireAt)
    put("title", title)
    put("body", body)
    put("sound", sound)
    soundUri?.let { put("soundUri", it) }
    tone?.let { put("tone", it) }
    vibration?.let { put("vibration", it) }
  }

  fun toMap(): Map<String, Any?> = linkedMapOf(
    "id" to id,
    "taskId" to taskId,
    "date" to date,
    "stage" to stage,
    "fireAt" to fireAt,
    "title" to title,
    "body" to body,
    "sound" to sound,
    "soundUri" to soundUri,
    "tone" to tone,
    "vibration" to vibration,
  )

  companion object {
    fun fromJson(json: JSONObject): AlarmSpec? {
      val id = json.optString("id", "").takeIf { it.isNotEmpty() } ?: return null
      return AlarmSpec(
        id = id,
        taskId = json.stringOrNull("taskId"),
        date = json.stringOrNull("date"),
        stage = json.optString("stage", "due"),
        fireAt = json.optLong("fireAt", 0L),
        title = json.optString("title", "Task alarm"),
        body = json.optString("body", ""),
        sound = json.optBoolean("sound", true),
        soundUri = json.stringOrNull("soundUri"),
        tone = json.stringOrNull("tone"),
        vibration = json.stringOrNull("vibration"),
      )
    }

    private fun JSONObject.stringOrNull(key: String): String? {
      if (!has(key) || isNull(key)) return null
      return optString(key).takeIf { it.isNotEmpty() }
    }
  }
}

/** Shape sent from the JS alarm planner through the Expo module bridge. */
class AlarmSpecRecord : expo.modules.kotlin.records.Record {
  @expo.modules.kotlin.records.Field
  var id: String = ""

  @expo.modules.kotlin.records.Field
  var taskId: String? = null

  @expo.modules.kotlin.records.Field
  var date: String? = null

  @expo.modules.kotlin.records.Field
  var stage: String = "due"

  @expo.modules.kotlin.records.Field
  var fireAt: Double = 0.0

  @expo.modules.kotlin.records.Field
  var title: String = "Task alarm"

  @expo.modules.kotlin.records.Field
  var body: String = ""

  @expo.modules.kotlin.records.Field
  var sound: Boolean = true

  @expo.modules.kotlin.records.Field
  var soundUri: String? = null

  @expo.modules.kotlin.records.Field
  var tone: String = "classic"

  @expo.modules.kotlin.records.Field
  var vibration: String = "medium"

  fun toSpec(): AlarmSpec = AlarmSpec(
    id = id.ifBlank { "kadi-${System.currentTimeMillis()}" },
    taskId = taskId,
    date = date,
    stage = stage.ifBlank { "due" },
    fireAt = fireAt.toLong(),
    title = title.ifBlank { "Task alarm" },
    body = body,
    sound = sound,
    soundUri = soundUri,
    tone = tone,
    vibration = vibration,
  )
}
