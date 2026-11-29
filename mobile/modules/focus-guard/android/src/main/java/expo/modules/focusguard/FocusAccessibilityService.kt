package expo.modules.focusguard

import android.accessibilityservice.AccessibilityService
import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.Handler
import android.os.Looper
import android.view.accessibility.AccessibilityEvent
import java.util.concurrent.Executors
import kotlin.math.acos
import kotlin.math.sqrt

/**
 * Watches which app comes to the foreground. When the Study app says distractions are blocked,
 * opening a blocked app sends you home and shows the block screen (or a warning in warnings mode).
 * Also polls the focus state, toggles Do Not Disturb during focus, runs the phone-down challenge
 * and refreshes the home-screen widget.
 */
class FocusAccessibilityService : AccessibilityService(), SensorEventListener {
  private val main = Handler(Looper.getMainLooper())
  private val io = Executors.newSingleThreadExecutor()
  private lateinit var store: GuardStore
  private var sensors: SensorManager? = null
  private var restGravity: FloatArray? = null
  private var tiltSince = 0L
  private var lastFocus = false

  private val pollTask = object : Runnable {
    override fun run() {
      poll()
      main.postDelayed(this, POLL_MS)
    }
  }

  override fun onServiceConnected() {
    super.onServiceConnected()
    store = GuardStore(this)
    main.post(pollTask)
  }

  override fun onDestroy() {
    main.removeCallbacks(pollTask)
    stopPhoneDown()
    super.onDestroy()
  }

  override fun onInterrupt() {}

  private fun poll() {
    io.execute {
      GuardApi.refresh(store)
      main.post { onStateChanged() }
    }
  }

  private fun onStateChanged() {
    val st = store.state()
    FocusWidget.updateAll(this)
    val focus = st?.inFocus == true
    if (focus != lastFocus) {
      lastFocus = focus
      if (focus) {
        if (st!!.autoDnd) setDnd(true)
        if (st.phoneDown && store.brokenSession != st.sessionStart) startPhoneDown() else stopPhoneDown()
      } else {
        setDnd(false)
        stopPhoneDown()
      }
    }
    // Re-check right when a session or window ends
    st?.until?.let { until -> val delay = until - System.currentTimeMillis() + 1500; if (delay in 1..POLL_MS) main.postDelayed({ poll() }, delay) }
  }

  override fun onAccessibilityEvent(event: AccessibilityEvent?) {
    if (event?.eventType != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) return
    val pkg = event.packageName?.toString() ?: return
    if (pkg == packageName || pkg == "com.android.systemui") return
    val st = store.state() ?: return
    if (!st.block || pkg !in st.blockedApps) return
    if (st.enforce == "warn" && store.allowUntil(pkg) > System.currentTimeMillis()) return

    performGlobalAction(GLOBAL_ACTION_HOME)
    startActivity(Intent(this, BlockActivity::class.java).apply {
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_NO_ANIMATION)
      putExtra(BlockActivity.EXTRA_PACKAGE, pkg)
    })
    if (System.currentTimeMillis() - store.stateAt > 60_000) poll()
  }

  // --- Do Not Disturb during focus (needs "Do Not Disturb access") ---
  private fun setDnd(on: Boolean) {
    val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    if (!nm.isNotificationPolicyAccessGranted) return
    if (on) {
      if (store.savedInterruptionFilter == -1) store.savedInterruptionFilter = nm.currentInterruptionFilter
      nm.setInterruptionFilter(NotificationManager.INTERRUPTION_FILTER_PRIORITY)
    } else if (store.savedInterruptionFilter != -1) {
      nm.setInterruptionFilter(store.savedInterruptionFilter)
      store.savedInterruptionFilter = -1
    }
  }

  // --- Phone-down challenge: lifting the phone (tilting > 35° for 2 s) breaks the session ---
  private fun startPhoneDown() {
    if (sensors != null) return
    val sm = getSystemService(Context.SENSOR_SERVICE) as SensorManager
    val accel = sm.getDefaultSensor(Sensor.TYPE_ACCELEROMETER) ?: return
    sensors = sm
    restGravity = null
    tiltSince = 0L
    sm.registerListener(this, accel, SensorManager.SENSOR_DELAY_NORMAL)
  }

  private fun stopPhoneDown() {
    sensors?.unregisterListener(this)
    sensors = null
  }

  override fun onSensorChanged(e: SensorEvent) {
    val g = e.values.copyOf(3)
    val rest = restGravity ?: run { restGravity = g; return }
    val dot = rest[0] * g[0] + rest[1] * g[1] + rest[2] * g[2]
    val norm = sqrt(rest[0] * rest[0] + rest[1] * rest[1] + rest[2] * rest[2]) * sqrt(g[0] * g[0] + g[1] * g[1] + g[2] * g[2])
    if (norm == 0f) return
    val angle = Math.toDegrees(acos((dot / norm).coerceIn(-1f, 1f)).toDouble())
    val now = System.currentTimeMillis()
    if (angle > 35) {
      if (tiltSince == 0L) tiltSince = now
      if (now - tiltSince > 2000) {
        stopPhoneDown()
        store.brokenSession = store.state()?.sessionStart
        io.execute {
          GuardApi.breakSession(store)
          main.post {
            lastFocus = false
            setDnd(false)
            FocusWidget.updateAll(this)
            startActivity(Intent(this, BlockActivity::class.java).apply {
              addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
              putExtra(BlockActivity.EXTRA_BROKEN, true)
            })
          }
        }
      }
    } else tiltSince = 0L
  }

  override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) {}

  companion object {
    const val POLL_MS = 60_000L
  }
}
