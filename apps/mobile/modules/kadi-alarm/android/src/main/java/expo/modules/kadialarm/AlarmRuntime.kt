package expo.modules.kadialarm

import android.content.Context
import android.os.Handler
import android.os.Looper
import java.util.concurrent.CopyOnWriteArrayList

/**
 * In-process bridge between the alarm service (which may run with JS asleep)
 * and the Expo module. Events are posted on the main thread before being sent
 * to JS.
 */
object AlarmRuntime {
  interface Listener {
    fun onActiveAlarmChanged(spec: AlarmSpec?)
    fun onPendingAlarmAction()
  }

  private val listeners = CopyOnWriteArrayList<Listener>()
  private val mainHandler = Handler(Looper.getMainLooper())

  @Volatile
  private var cached: AlarmSpec? = null

  @Volatile
  private var loaded = false

  /**
   * True only while the foreground service exists in this process. An active
   * alarm saved on disk without a live service is stale (for example after a
   * force-stop) and must not make the in-app host skip its own audio.
   */
  @Volatile
  private var serviceAlive = false

  fun serviceStarted() {
    serviceAlive = true
  }

  fun serviceStopped() {
    serviceAlive = false
  }

  fun addListener(listener: Listener) {
    listeners.add(listener)
  }

  fun removeListener(listener: Listener) {
    listeners.remove(listener)
  }

  fun active(context: Context): AlarmSpec? {
    if (!serviceAlive) {
      loaded = false
      cached = null
      AlarmStore.clearActive(context)
      return null
    }
    if (loaded) return cached
    cached = AlarmStore.active(context)
    loaded = true
    return cached
  }

  fun update(context: Context, spec: AlarmSpec?) {
    cached = spec
    loaded = true
    if (spec == null) {
      AlarmStore.clearActive(context)
    } else {
      AlarmStore.setActive(context, spec)
    }
    mainHandler.post {
      listeners.forEach { it.onActiveAlarmChanged(spec) }
    }
  }

  fun reset() {
    cached = null
    loaded = false
  }

  fun notifyPendingAction() {
    mainHandler.post {
      listeners.forEach { it.onPendingAlarmAction() }
    }
  }
}
