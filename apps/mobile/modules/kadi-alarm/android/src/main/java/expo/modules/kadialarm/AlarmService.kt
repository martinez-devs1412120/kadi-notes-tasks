package expo.modules.kadialarm

import android.app.Service
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import android.util.Log

/**
 * Foreground service that keeps the alarm sound, vibration and ongoing
 * notification alive while Kadi is backgrounded or the device is asleep.
 */
class AlarmService : Service() {
  companion object {
    private const val TAG = "KadiAlarm"
    private const val ACTION_START = "expo.modules.kadialarm.START"
    private const val ACTION_STOP = "expo.modules.kadialarm.STOP"

    fun start(context: Context, spec: AlarmSpec) {
      val intent = Intent(context, AlarmService::class.java).apply {
        action = ACTION_START
        putExtra(AlarmReceiver.EXTRA_ALARM, spec.toJson().toString())
      }
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        context.startForegroundService(intent)
      } else {
        context.startService(intent)
      }
    }

    /** Stop the service and discard the active alarm in one step. */
    fun stopNow(context: Context) {
      try {
        context.stopService(Intent(context, AlarmService::class.java))
      } catch (_: Exception) {
        /* already stopped */
      }
      AlarmRuntime.serviceStopped()
      AlarmRuntime.update(context, null)
      AlarmNotifier.cancel(context)
    }
  }

  private var player: AlarmPlayer? = null
  private var wakeLock: PowerManager.WakeLock? = null
  private var current: AlarmSpec? = null
  private var stopping = false

  override fun onCreate() {
    super.onCreate()
    AlarmNotifier.ensureChannel(this)
    AlarmRuntime.serviceStarted()
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    if (intent?.action == ACTION_STOP) {
      finishAlarm()
      return START_NOT_STICKY
    }

    val spec = intent?.getStringExtra(AlarmReceiver.EXTRA_ALARM)?.let { raw ->
      try {
        AlarmSpec.fromJson(org.json.JSONObject(raw))
      } catch (_: Exception) {
        null
      }
    } ?: AlarmStore.active(this)

    if (spec == null) {
      finishAlarm()
      return START_NOT_STICKY
    }

    current = spec
    try {
      startForeground(AlarmNotifier.NOTIFICATION_ID, AlarmNotifier.build(this, spec, ongoing = true))
    } catch (error: Exception) {
      Log.e(TAG, "Alarm service could not go foreground", error)
      stopSelf()
      return START_NOT_STICKY
    }

    AlarmRuntime.update(this, spec)
    acquireWakeLock()

    player?.release()
    player = AlarmPlayer(this, spec).also { it.start() }
    return START_STICKY
  }

  override fun onDestroy() {
    releaseResources()
    AlarmRuntime.serviceStopped()
    super.onDestroy()
  }

  override fun onBind(intent: Intent?): IBinder? = null

  private fun finishAlarm() {
    if (stopping) return
    stopping = true
    releaseResources()
    AlarmRuntime.serviceStopped()
    AlarmRuntime.update(this, null)
    AlarmNotifier.cancel(this)
    try {
      stopForeground(STOP_FOREGROUND_REMOVE)
    } catch (_: Exception) {
      /* older implementations may not support the flag overload */
    }
    stopSelf()
  }

  private fun releaseResources() {
    player?.release()
    player = null
    try {
      wakeLock?.release()
    } catch (_: Exception) {
      /* lock may already be released */
    }
    wakeLock = null
    current = null
  }

  private fun acquireWakeLock() {
    if (wakeLock?.isHeld == true) return
    try {
      val power = getSystemService(PowerManager::class.java) ?: return
      wakeLock = power.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "kadi:task-alarm").apply {
        setReferenceCounted(false)
        acquire()
      }
    } catch (error: Exception) {
      Log.w(TAG, "Could not acquire alarm wake lock", error)
    }
  }
}
