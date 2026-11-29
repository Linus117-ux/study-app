package expo.modules.focusguard

import android.content.Context
import org.json.JSONObject

/** Device token, app address and the last focus state, shared by the module, service, block screen and widget. */
class GuardStore(context: Context) {
  private val prefs = context.applicationContext.getSharedPreferences("focus_guard", Context.MODE_PRIVATE)

  var appUrl: String
    get() = prefs.getString("appUrl", "") ?: ""
    set(v) = prefs.edit().putString("appUrl", v.trimEnd('/')).apply()

  var token: String
    get() = prefs.getString("token", "") ?: ""
    set(v) = prefs.edit().putString("token", v.trim()).apply()

  val configured get() = appUrl.isNotEmpty() && token.isNotEmpty()

  var stateJson: String?
    get() = prefs.getString("state", null)
    set(v) = prefs.edit().putString("state", v).putLong("stateAt", System.currentTimeMillis()).apply()

  val stateAt get() = prefs.getLong("stateAt", 0L)

  var lastError: String?
    get() = prefs.getString("error", null)
    set(v) = prefs.edit().putString("error", v).apply()

  /** Interruption filter to restore after a focus session turned Do Not Disturb on (-1 = we didn't change it). */
  var savedInterruptionFilter: Int
    get() = prefs.getInt("savedFilter", -1)
    set(v) = prefs.edit().putInt("savedFilter", v).apply()

  /** Warning mode: package → allowed until (ms). */
  fun allowUntil(pkg: String): Long = prefs.getLong("allow:$pkg", 0L)
  fun allowFor(pkg: String, ms: Long) = prefs.edit().putLong("allow:$pkg", System.currentTimeMillis() + ms).apply()

  /** Session id (start time) whose phone-down challenge already fired. */
  var brokenSession: String?
    get() = prefs.getString("brokenSession", null)
    set(v) = prefs.edit().putString("brokenSession", v).apply()

  fun state(): GuardState? = stateJson?.let { runCatching { GuardState(JSONObject(it)) }.getOrNull() }
}

/** Typed view of /api/device/state. */
class GuardState(val json: JSONObject) {
  val mode: String = json.optString("mode", "default")
  val enforce: String = json.optString("enforce", "warn")
  private val blockFlag: Boolean = json.optBoolean("block", false)
  val until: Long? = json.optString("until", "").takeIf { it.isNotEmpty() && it != "null" }?.let { parseIso(it) }
  val message: String = json.optString("message", "")
  val balance: Int = json.optInt("balance_minutes", 0)
  val studyToday: Int = json.optInt("study_minutes_today", 0)
  val phoneDown: Boolean = json.optBoolean("phone_down_challenge", false)
  val autoDnd: Boolean = json.optBoolean("auto_dnd", true)
  val sessionStart: String? = json.optJSONObject("session")?.optString("started_at")
  val blockedApps: Set<String> = json.optJSONArray("blocked_apps")?.let { a -> (0 until a.length()).map { a.getString(it) }.toSet() } ?: emptySet()

  /** A focus/free/channel window that has already ended no longer counts, even before the next poll. */
  private val expired get() = until != null && System.currentTimeMillis() > until
  val inFocus get() = mode == "focus" && !expired
  val block: Boolean
    get() = when {
      enforce == "off" -> false
      expired && mode == "focus" -> false
      expired && (mode == "free_time" || mode == "channel_window") -> true // window over: back to default blocking
      else -> blockFlag
    }

  companion object {
    private val ISO = Regex("""(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2}):(\d{2})(?:\.(\d+))?(Z|[+-]\d{2}:?\d{2})?""")

    /** Parses Postgres/ISO timestamps such as 2026-11-30T12:34:56.123456+00:00 (works on every Android version). */
    fun parseIso(s: String): Long? {
      val m = ISO.find(s) ?: return null
      val g = m.groupValues
      val cal = java.util.Calendar.getInstance(java.util.TimeZone.getTimeZone("UTC"))
      cal.clear()
      cal.set(g[1].toInt(), g[2].toInt() - 1, g[3].toInt(), g[4].toInt(), g[5].toInt(), g[6].toInt())
      val millis = g[7].padEnd(3, '0').take(3).toIntOrNull() ?: 0
      val tz = g[8]
      val offsetMs = if (tz.isEmpty() || tz == "Z") 0L else {
        val sign = if (tz[0] == '-') -1 else 1
        val digits = tz.substring(1).replace(":", "")
        sign * (digits.substring(0, 2).toLong() * 60 + digits.substring(2, 4).toLong()) * 60_000L
      }
      return cal.timeInMillis + millis - offsetMs
    }
  }
}
