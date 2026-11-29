package expo.modules.focusguard

import android.app.AppOpsManager
import android.app.NotificationManager
import android.app.usage.UsageStatsManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Process
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.util.Calendar

/** JS bridge: configure the device token, check/open permissions, refresh state, usage stats. */
class FocusGuardModule : Module() {
  private val context: Context get() = requireNotNull(appContext.reactContext) { "No React context" }
  private val store get() = GuardStore(context)

  override fun definition() = ModuleDefinition {
    Name("FocusGuard")

    Function("configure") { appUrl: String, token: String ->
      store.appUrl = appUrl
      if (token.isNotBlank()) store.token = token
      FocusWidget.updateAll(context)
    }

    Function("getStatus") {
      mapOf(
        "configured" to store.configured,
        "appUrl" to store.appUrl,
        "accessibilityEnabled" to accessibilityEnabled(),
        "usageAccess" to usageAccess(),
        "dndAccess" to (context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).isNotificationPolicyAccessGranted,
        "state" to store.stateJson,
        "stateAt" to store.stateAt.toDouble(),
        "error" to store.lastError,
      )
    }

    AsyncFunction("refresh") {
      GuardApi.refresh(store)
      FocusWidget.updateAll(context)
      store.stateJson
    }

    Function("openAccessibilitySettings") { open(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)) }
    Function("openUsageAccessSettings") { open(Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS)) }
    Function("openDndSettings") { open(Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS)) }
    Function("openAppSettings") { open(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:${context.packageName}"))) }

    /** Minutes spent today in the blocked apps (needs Usage access). */
    Function("distractingMinutesToday") {
      if (!usageAccess()) return@Function -1.0
      val usm = context.getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
      val start = Calendar.getInstance().apply { set(Calendar.HOUR_OF_DAY, 0); set(Calendar.MINUTE, 0); set(Calendar.SECOND, 0) }.timeInMillis
      val blocked = store.state()?.blockedApps ?: emptySet()
      val stats = usm.queryAndAggregateUsageStats(start, System.currentTimeMillis())
      stats.filterKeys { it in blocked }.values.sumOf { it.totalTimeInForeground } / 60_000.0
    }
  }

  private fun open(intent: Intent) {
    context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
  }

  private fun accessibilityEnabled(): Boolean {
    val enabled = Settings.Secure.getString(context.contentResolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES) ?: return false
    val me = ComponentName(context, FocusAccessibilityService::class.java)
    return enabled.split(':').any { ComponentName.unflattenFromString(it) == me }
  }

  private fun usageAccess(): Boolean {
    val ops = context.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
    val mode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q)
      ops.unsafeCheckOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), context.packageName)
    else @Suppress("DEPRECATION") ops.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), context.packageName)
    return mode == AppOpsManager.MODE_ALLOWED
  }
}
