import android.app.Activity
import android.content.Context
import android.content.Intent
import android.os.Handler
import android.os.Looper
import android.provider.AlarmClock
import android.widget.Toast
import kotlin.math.max

object ClockActions {
    private const val DEFAULT_TIMER_SECONDS = 600
    private const val DEFAULT_OPEN_URL_DELAY_MS = 500L
    private val mainHandler = Handler(Looper.getMainLooper())

    fun showTimers(
        context: Context,
        url: String? = null,
        onOpenUrl: ((String) -> Unit)? = null
    ) {
        try {
            val clockIntent = Intent(AlarmClock.ACTION_SHOW_TIMERS).apply {
                if (context !is Activity) {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
            }
            
            context.startActivity(clockIntent)
            
            if (!url.isNullOrBlank()) {
                onOpenUrl?.invoke(url)
            }
        } catch (e: Exception) {
            e.printStackTrace()
            Toast.makeText(context, "Failed to show timers", Toast.LENGTH_SHORT).show()
        }
    }
    
    fun setTimer(
        context: Context,
        durationSeconds: Int = DEFAULT_TIMER_SECONDS,
        skipUi: Boolean = true,
        title: String? = null,
        url: String? = null,
        openUrlDelayMs: Long = DEFAULT_OPEN_URL_DELAY_MS,
        onOpenUrl: ((String) -> Unit)? = null,
        onComplete: (() -> Unit)? = null
    ) {
        val safeSeconds = durationSeconds.coerceAtLeast(0)
        var timerLaunched = false
        try {
            val timerIntent = Intent(AlarmClock.ACTION_SET_TIMER).apply {
                putExtra(AlarmClock.EXTRA_LENGTH, safeSeconds)
                if (skipUi) {
                    putExtra(AlarmClock.EXTRA_SKIP_UI, true)
                }
                if (!title.isNullOrBlank()) {
                    putExtra(AlarmClock.EXTRA_MESSAGE, title)
                }
                // 僅非 Activity Context 才加 NEW_TASK，避免時鐘 Activity 掛在呼叫端的 Task 內被覆蓋或打斷
                if (context !is Activity) {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
            }
            if (timerIntent.resolveActivity(context.packageManager) != null) {
                context.startActivity(timerIntent)
                timerLaunched = true
            } else {
                Toast.makeText(context, "No app available to set timer", Toast.LENGTH_SHORT).show()
            }
        } catch (e: Exception) {
            e.printStackTrace()
            Toast.makeText(context, "Failed to set timer", Toast.LENGTH_SHORT).show()
        }

        if (!url.isNullOrBlank() && onOpenUrl != null) {
            // startActivity() 為非同步，skipUi=true 時保留短暫緩衝讓時鐘 App 先處理 Intent
            val delayMs = if (timerLaunched && skipUi) openUrlDelayMs.coerceAtLeast(0L) else 0L
            if (delayMs > 0L) {
                mainHandler.postDelayed({
                    onOpenUrl.invoke(url)
                    onComplete?.invoke()
                }, delayMs)
            } else {
                onOpenUrl.invoke(url)
                onComplete?.invoke()
            }
        } else {
            onComplete?.invoke()
        }
    }

    fun parseDurationSeconds(rawDuration: String?): Int {
        if (rawDuration == null || rawDuration.trim { it <= ' ' }.isEmpty()) {
            return DEFAULT_TIMER_SECONDS
        }

        try {
            val seconds = rawDuration.trim { it <= ' ' }.toInt()
            return max(0, seconds)
        } catch (e: NumberFormatException) {
            return DEFAULT_TIMER_SECONDS
        }
    }

    fun parseSkipUi(rawSkipUi: String?, defaultValue: Boolean = true): Boolean {
        return when (rawSkipUi?.trim()?.lowercase()) {
            "true" -> true
            "false" -> false
            else -> defaultValue
        }
    }
}

