package expo.modules.kadialarm

import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class KadiAlarmModule : Module() {
  private val runtimeListener = object : AlarmRuntime.Listener {
    override fun onActiveAlarmChanged(spec: AlarmSpec?) {
      sendEvent("onAlarmStateChanged", mapOf("active" to spec?.toMap()))
    }

    override fun onPendingAlarmAction() {
      sendEvent("onAlarmAction", mapOf<String, Any?>())
    }
  }

  override fun definition() = ModuleDefinition {
    Name("KadiAlarm")
    Events("onAlarmStateChanged", "onAlarmAction")

    OnCreate {
      AlarmRuntime.addListener(runtimeListener)
    }

    OnDestroy {
      AlarmRuntime.removeListener(runtimeListener)
    }

    AsyncFunction("scheduleAlarms") { specs: List<AlarmSpecRecord> ->
      val context = appContext.reactContext ?: return@AsyncFunction 0
      AlarmScheduler.scheduleAll(context, specs.map { it.toSpec() })
    }

    AsyncFunction("scheduleAlarm") { spec: AlarmSpecRecord ->
      val context = appContext.reactContext ?: return@AsyncFunction false
      AlarmScheduler.scheduleOne(context, spec.toSpec())
    }

    AsyncFunction("cancelAlarms") {
      appContext.reactContext?.let { AlarmScheduler.cancelAll(it) }
    }

    AsyncFunction("getActiveAlarm") {
      val context = appContext.reactContext ?: return@AsyncFunction null
      AlarmRuntime.active(context)?.toMap()
    }

    AsyncFunction("stopAlarm") {
      appContext.reactContext?.let { AlarmService.stopNow(it) }
    }

    /** Used by the in-app Test alarm button; starts ringing immediately. */
    AsyncFunction("previewAlarm") { spec: AlarmSpecRecord ->
      val context = appContext.reactContext ?: return@AsyncFunction
      val preview = spec.toSpec().copy(
        fireAt = System.currentTimeMillis(),
        stage = "test",
      )
      AlarmService.start(context, preview)
    }

    AsyncFunction("getPendingAction") {
      val context = appContext.reactContext ?: return@AsyncFunction null
      AlarmStore.consumePendingAction(context)?.toMap()
    }

    AsyncFunction("canUseFullScreenIntent") {
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
        return@AsyncFunction true
      }
      val context = appContext.reactContext ?: return@AsyncFunction false
      val manager = context.getSystemService(android.app.NotificationManager::class.java)
      manager?.canUseFullScreenIntent() ?: true
    }

    AsyncFunction("openFullScreenIntentSettings") {
      val context = appContext.reactContext ?: return@AsyncFunction false
      val packageUri = Uri.parse("package:${context.packageName}")
      val intent = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
        Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, packageUri)
      } else {
        Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, packageUri)
      }
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      try {
        context.startActivity(intent)
        true
      } catch (_: Exception) {
        false
      }
    }
  }
}
