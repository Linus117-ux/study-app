package expo.modules.focusguard

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews
import java.util.concurrent.Executors

/** Home-screen widget: today's study minutes, earned free time and current mode. Tap opens Study. */
class FocusWidget : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    render(context, manager, ids)
    // Refresh from the server too (the accessibility service also refreshes it every minute)
    val pending = goAsync()
    Executors.newSingleThreadExecutor().execute {
      GuardApi.refresh(GuardStore(context))
      render(context, manager, ids)
      pending.finish()
    }
  }

  companion object {
    private val MODE = mapOf(
      "focus" to "🎯 Focus session",
      "bedtime" to "🌙 Bedtime lock",
      "channel_window" to "🎬 Channel window",
      "free_time" to "🎮 Free time",
      "default" to "📚 Study first",
    )

    fun updateAll(context: Context) {
      val manager = AppWidgetManager.getInstance(context)
      val ids = manager.getAppWidgetIds(ComponentName(context, FocusWidget::class.java))
      if (ids.isNotEmpty()) render(context, manager, ids)
    }

    fun render(context: Context, manager: AppWidgetManager, ids: IntArray) {
      val store = GuardStore(context)
      val st = store.state()
      val views = RemoteViews(context.packageName, R.layout.focus_widget)
      if (st == null) {
        views.setTextViewText(R.id.widget_title, "Study")
        views.setTextViewText(R.id.widget_line1, if (store.configured) "Connecting…" else "Open Study to set up")
        views.setTextViewText(R.id.widget_line2, "")
      } else {
        views.setTextViewText(R.id.widget_title, MODE[st.mode] ?: "Study")
        views.setTextViewText(R.id.widget_line1, "${st.studyToday} min studied today")
        views.setTextViewText(R.id.widget_line2, "${st.balance} free min earned")
      }
      val launch = context.packageManager.getLaunchIntentForPackage(context.packageName) ?: Intent()
      val pi = PendingIntent.getActivity(context, 0, launch, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
      views.setOnClickPendingIntent(R.id.widget_root, pi)
      manager.updateAppWidget(ids, views)
    }
  }
}
