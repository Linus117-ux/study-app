package expo.modules.focusguard

import android.app.Activity
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.view.ViewGroup
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import java.util.concurrent.Executors

/** Full-screen "back to studying" screen shown when a blocked app is opened. */
class BlockActivity : Activity() {
  private val main = Handler(Looper.getMainLooper())
  private lateinit var countdown: TextView
  private var until: Long? = null

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    val store = GuardStore(this)
    val st = store.state()
    val pkg = intent.getStringExtra(EXTRA_PACKAGE)
    val broken = intent.getBooleanExtra(EXTRA_BROKEN, false)
    until = st?.until

    val dp = resources.displayMetrics.density
    val root = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER
      setBackgroundColor(Color.parseColor("#09090B"))
      setPadding((32 * dp).toInt(), (32 * dp).toInt(), (32 * dp).toInt(), (32 * dp).toInt())
    }
    fun text(s: String, size: Float, color: String = "#FAFAFA", bold: Boolean = false) = TextView(this).apply {
      text = s
      textSize = size
      setTextColor(Color.parseColor(color))
      gravity = Gravity.CENTER
      if (bold) typeface = Typeface.DEFAULT_BOLD
      setPadding(0, (6 * dp).toInt(), 0, (6 * dp).toInt())
    }
    fun button(label: String, primary: Boolean, onClick: () -> Unit) = Button(this).apply {
      text = label
      isAllCaps = false
      setTextColor(Color.WHITE)
      setBackgroundColor(Color.parseColor(if (primary) "#4F46E5" else "#27272A"))
      layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { topMargin = (10 * dp).toInt() }
      setOnClickListener { onClick() }
    }

    val title = when {
      broken -> "Phone-down challenge failed"
      st?.mode == "focus" -> "Focus session"
      st?.mode == "bedtime" -> "Bedtime lock"
      else -> "Study first"
    }
    root.addView(text(title, 26f, bold = true))
    if (pkg != null) root.addView(text(appLabel(pkg) + " is blocked right now.", 15f, "#A1A1AA"))
    countdown = text("", 54f, bold = true)
    root.addView(countdown)
    root.addView(text(if (broken) "You picked up the phone, so the session ended. Minutes so far still count." else st?.message ?: "", 15f, "#A1A1AA"))

    root.addView(button("Go to home screen", true) { goHome() })
    root.addView(button("Open Study", false) {
      packageManager.getLaunchIntentForPackage(packageName)?.let { startActivity(it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
      finish()
    })
    if (!broken && st != null && pkg != null) {
      if (st.enforce == "warn") {
        root.addView(button("Continue anyway (5 min)", false) {
          store.allowFor(pkg, 5 * 60_000L)
          packageManager.getLaunchIntentForPackage(pkg)?.let { startActivity(it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
          finish()
        })
      } else if (st.mode == "default" && st.balance > 0) {
        val minutes = minOf(15, st.balance)
        root.addView(button("Use $minutes of my ${st.balance} earned minutes", false) {
          Executors.newSingleThreadExecutor().execute {
            val ok = GuardApi.startFreeTime(store, minutes)
            main.post {
              if (ok) {
                packageManager.getLaunchIntentForPackage(pkg)?.let { startActivity(it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
                finish()
              } else countdown.text = "Couldn't start free time"
            }
          }
        })
      }
    }
    setContentView(root)
    tick()
  }

  private fun tick() {
    val u = until
    if (u == null) { countdown.text = ""; return }
    val ms = u - System.currentTimeMillis()
    if (ms <= 0) { countdown.text = "0:00"; return }
    countdown.text = String.format("%d:%02d", ms / 60_000, (ms % 60_000) / 1000)
    main.postDelayed({ tick() }, 1000)
  }

  private fun appLabel(pkg: String): String = runCatching {
    packageManager.getApplicationLabel(packageManager.getApplicationInfo(pkg, 0)).toString()
  }.getOrDefault(pkg)

  private fun goHome() {
    startActivity(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    finish()
  }

  @Deprecated("Back goes home rather than back into the blocked app")
  override fun onBackPressed() = goHome()

  override fun onDestroy() {
    main.removeCallbacksAndMessages(null)
    super.onDestroy()
  }

  companion object {
    const val EXTRA_PACKAGE = "package"
    const val EXTRA_BROKEN = "broken"
  }
}
