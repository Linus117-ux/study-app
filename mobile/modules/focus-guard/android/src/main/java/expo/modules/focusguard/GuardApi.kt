package expo.modules.focusguard

import java.net.HttpURLConnection
import java.net.URL

/** Minimal client for the Study app's device API (call off the main thread). */
object GuardApi {
  private fun call(store: GuardStore, method: String, path: String, body: String? = null): String {
    val conn = URL(store.appUrl + path).openConnection() as HttpURLConnection
    try {
      conn.requestMethod = method
      conn.connectTimeout = 10_000
      conn.readTimeout = 15_000
      conn.setRequestProperty("Authorization", "Bearer ${store.token}")
      if (body != null) {
        conn.doOutput = true
        conn.setRequestProperty("Content-Type", "application/json")
        conn.outputStream.use { it.write(body.toByteArray()) }
      }
      val code = conn.responseCode
      val text = (if (code in 200..299) conn.inputStream else conn.errorStream)?.bufferedReader()?.use { it.readText() } ?: ""
      if (code == 401) throw IllegalStateException("Device token was revoked or is wrong")
      if (code !in 200..299) throw IllegalStateException("HTTP $code: ${text.take(120)}")
      return text
    } finally {
      conn.disconnect()
    }
  }

  /** Fetch and store the current state. Returns it, or null on failure (the last state is kept). */
  fun refresh(store: GuardStore): GuardState? {
    if (!store.configured) return null
    return try {
      val text = call(store, "GET", "/api/device/state")
      store.stateJson = text
      store.lastError = null
      store.state()
    } catch (e: Exception) {
      store.lastError = e.message
      null
    }
  }

  fun startFreeTime(store: GuardStore, minutes: Int): Boolean = try {
    store.stateJson = call(store, "POST", "/api/device/free", """{"minutes":$minutes}""")
    true
  } catch (e: Exception) {
    store.lastError = e.message
    false
  }

  fun breakSession(store: GuardStore) {
    runCatching { store.stateJson = call(store, "POST", "/api/device/break") }
  }
}
