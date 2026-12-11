package expo.modules.kadialarm

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.media.MediaPlayer
import android.net.Uri
import android.os.Build
import android.os.VibrationAttributes
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.util.Log

/**
 * Plays the chosen tone on the alarm audio stream and runs an amplitude
 * controlled repeating vibration. Both keep going until the service is
 * explicitly stopped by Done (or a snooze replaces the alarm).
 */
class AlarmPlayer(
  private val context: Context,
  private val spec: AlarmSpec,
) {
  private var player: MediaPlayer? = null
  private var vibrator: Vibrator? = null
  private var audioManager: AudioManager? = null
  private var focusRequest: AudioFocusRequest? = null
  private var fallbackPlayed = false

  @Volatile
  private var released = false

  fun start() {
    if (spec.sound) startAudio()
    startVibration()
  }

  fun release() {
    if (released) return
    released = true
    try {
      player?.stop()
    } catch (_: Exception) {
      /* the player may not have reached the started state */
    }
    try {
      player?.release()
    } catch (_: Exception) {
      /* already released */
    }
    player = null
    try {
      vibrator?.cancel()
    } catch (_: Exception) {
      /* vibrator may be unavailable */
    }
    vibrator = null
    abandonFocus()
  }

  private fun startAudio() {
    val attributes = alarmAudioAttributes()
    requestFocus(attributes)

    if (!playUri(spec.soundUri, attributes)) {
      if (!playResource(attributes)) {
        Log.e("KadiAlarm", "No alarm sound could be played for ${spec.id}")
      }
    }
  }

  private fun playUri(uriString: String?, attributes: AudioAttributes): Boolean {
    if (uriString.isNullOrBlank()) return false
    return try {
      val media = newPlayer(attributes)
      media.setDataSource(context, Uri.parse(uriString))
      startPlayer(media)
      true
    } catch (error: Exception) {
      Log.w("KadiAlarm", "Custom alarm sound failed; using built-in tone", error)
      false
    }
  }

  private fun playResource(attributes: AudioAttributes): Boolean {
    return try {
      val media = newPlayer(attributes)
      media.setDataSource(
        context,
        Uri.parse("android.resource://${context.packageName}/${spec.toneResource()}"),
      )
      startPlayer(media)
      true
    } catch (error: Exception) {
      Log.e("KadiAlarm", "Built-in alarm tone failed", error)
      false
    }
  }

  private fun newPlayer(attributes: AudioAttributes): MediaPlayer {
    return MediaPlayer().apply {
      setAudioAttributes(attributes)
      isLooping = true
      setVolume(1f, 1f)
      setOnErrorListener { failed, _, _ ->
        try {
          failed.release()
        } catch (_: Exception) {
          /* already gone */
        }
        if (player === failed) player = null
        if (!fallbackPlayed && !released) {
          fallbackPlayed = true
          playResource(attributes)
        }
        true
      }
    }
  }

  private fun startPlayer(media: MediaPlayer) {
    media.prepare()
    if (released) {
      media.release()
      return
    }
    player = media
    media.start()
  }

  private fun requestFocus(attributes: AudioAttributes) {
    val manager = context.getSystemService(AudioManager::class.java) ?: return
    audioManager = manager
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val request = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
        .setAudioAttributes(attributes)
        .setWillPauseWhenDucked(false)
        .setOnAudioFocusChangeListener { _ ->
          // An alarm is expected to keep ringing through focus changes.
        }
        .build()
      focusRequest = request
      manager.requestAudioFocus(request)
    } else {
      @Suppress("DEPRECATION")
      manager.requestAudioFocus(
        { _ -> },
        AudioManager.STREAM_ALARM,
        AudioManager.AUDIOFOCUS_GAIN_TRANSIENT,
      )
    }
  }

  private fun abandonFocus() {
    val manager = audioManager ?: return
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        focusRequest?.let { manager.abandonAudioFocusRequest(it) }
      } else {
        @Suppress("DEPRECATION")
        manager.abandonAudioFocus { _ -> }
      }
    } catch (_: Exception) {
      /* focus may already be gone */
    }
    focusRequest = null
    audioManager = null
  }

  /**
   * Android only allows background apps to vibrate when the effect carries an
   * alarm/ringtone/notification usage. Without it the tone below still rings
   * while Kadi is closed, but the vibration is silently dropped.
   */
  private fun startVibration() {
    val mode = spec.vibration ?: "medium"
    if (mode == "off") return

    val device = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      (context.getSystemService(VibratorManager::class.java))?.defaultVibrator
    } else {
      @Suppress("DEPRECATION")
      context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
    } ?: return
    if (!device.hasVibrator()) {
      Log.w("KadiAlarm", "No vibrator available for ${spec.id}")
      return
    }

    vibrator = device
    val timings: LongArray
    val amplitudes: IntArray
    when (mode) {
      "light" -> {
        timings = longArrayOf(0, 180, 1400)
        amplitudes = intArrayOf(0, 140, 0)
      }
      "strong" -> {
        timings = longArrayOf(0, 1100, 120, 1100, 120, 1100, 500)
        amplitudes = intArrayOf(0, 255, 0, 255, 0, 255, 0)
      }
      else -> {
        timings = longArrayOf(0, 600, 400)
        amplitudes = intArrayOf(0, 210, 0)
      }
    }

    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
        val attributes = VibrationAttributes.createForUsage(VibrationAttributes.USAGE_ALARM)
        device.vibrate(vibrationEffect(device, timings, amplitudes), attributes)
      } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        @Suppress("DEPRECATION")
        device.vibrate(vibrationEffect(device, timings, amplitudes), alarmAudioAttributes())
      } else {
        @Suppress("DEPRECATION")
        device.vibrate(timings, REPEAT_FROM_START, alarmAudioAttributes())
      }
    } catch (error: Exception) {
      Log.e("KadiAlarm", "Could not start alarm vibration for ${spec.id}", error)
    }
  }

  private fun vibrationEffect(
    device: Vibrator,
    timings: LongArray,
    amplitudes: IntArray,
  ): VibrationEffect {
    // Some devices report no amplitude control; use the on/off overload there
    // instead of passing amplitudes the hardware may reject.
    return if (device.hasAmplitudeControl()) {
      VibrationEffect.createWaveform(timings, amplitudes, REPEAT_FROM_START)
    } else {
      VibrationEffect.createWaveform(timings, REPEAT_FROM_START)
    }
  }

  private fun alarmAudioAttributes(): AudioAttributes =
    AudioAttributes.Builder()
      .setUsage(AudioAttributes.USAGE_ALARM)
      .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
      .build()

  companion object {
    private const val REPEAT_FROM_START = 0
  }
}
