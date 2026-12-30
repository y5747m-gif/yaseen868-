package com.motionpro.model

/**
 * نموذج البيانات الأساسي. الإحداثيات x/y نسبة من 0 إلى 1 من عرض/ارتفاع الكانفس،
 * وبكده المشروع يتنقل بين الدقات (720p / 1080p / 4K) من غير ما الترتيب يتغير.
 */
enum class LayerType { VIDEO, IMAGE, TEXT, SHAPE, AUDIO }

data class Transform(
    val x: Float = 0.5f,
    val y: Float = 0.5f,
    val scale: Float = 1f,
    val rotation: Float = 0f,
)

/** easing: linear | easeIn | easeOut | easeInOut — يتحكم في المنحنى من هذا المفتاح إلى التالي. */
data class Keyframe(
    val timeMs: Long,
    val property: String,
    val value: Float,
    val easing: String = "linear",
)

data class Layer(
    val id: String,
    val type: LayerType,
    val name: String,
    val startMs: Long,
    val endMs: Long,
    val zIndex: Int,
    val transform: Transform = Transform(),
    val keyframes: List<Keyframe> = emptyList(),
    val text: String? = null,
    val mediaUri: String? = null,
    /** للأشكال: rect | circle | triangle | star | ring | line */
    val shape: String? = null,
    val colorArgb: Long = 0xFF7C3AEDL,
    val opacity: Float = 1f,
    val fontSizeSp: Float = 72f,
    val animationIn: String? = null,
    val animationOut: String? = null,
)

data class Project(
    val id: String,
    val name: String,
    val width: Int,
    val height: Int,
    val fps: Int,
    val durationMs: Long,
    val layers: List<Layer>,
    val background: Long = 0xFF07091AL,
)

/** يحسب قيمة الخاصية عند زمن معين بين المفاتيح. */
fun valueAt(keyframes: List<Keyframe>, timeMs: Long, default: Float): Float {
    if (keyframes.isEmpty()) return default
    val sorted = keyframes.sortedBy { it.timeMs }
    if (timeMs <= sorted.first().timeMs) return sorted.first().value
    if (timeMs >= sorted.last().timeMs) return sorted.last().value
    val a = sorted.last { it.timeMs <= timeMs }
    val b = sorted.first { it.timeMs > timeMs }
    val raw = (timeMs - a.timeMs).toFloat() / (b.timeMs - a.timeMs).toFloat()
    return a.value + (b.value - a.value) * ease(b.easing, raw)
}

fun ease(name: String, t: Float): Float = when (name) {
    "easeIn" -> t * t
    "easeOut" -> 1f - (1f - t) * (1f - t)
    "easeInOut" -> if (t < 0.5f) 2f * t * t else 1f - (-2f * t + 2f) * (-2f * t + 2f) / 2f
    else -> t
}

/** الحالة المرسومة للطبقة عند زمن معين بعد تطبيق المفاتيح. */
data class RenderState(
    val x: Float,
    val y: Float,
    val scale: Float,
    val rotation: Float,
    val opacity: Float,
)

fun Layer.isActiveAt(t: Long): Boolean = t >= startMs && t < endMs

fun Layer.stateAt(t: Long): RenderState {
    fun prop(name: String, def: Float) = valueAt(keyframes.filter { it.property == name }, t, def)
    return RenderState(
        x = prop("x", transform.x),
        y = prop("y", transform.y),
        scale = prop("scale", transform.scale),
        rotation = prop("rotation", transform.rotation),
        opacity = prop("opacity", opacity).coerceIn(0f, 1f),
    )
}

/**
 * نصف أبعاد تقريبية للطبقة بالنسبة للكانفس (نسبة)، تُستخدم في اختبار النقر والسحب.
 * الأشكال والصور: 240 بكسل أساس، والنص يُقدّر من طوله وحجم الخط.
 */
fun Layer.halfExtents(p: Project, scale: Float): Pair<Float, Float> = when (type) {
    LayerType.TEXT -> {
        val len = (text?.length ?: 1).coerceAtLeast(1)
        val w = len * fontSizeSp * 0.6f
        val h = fontSizeSp * 1.2f
        Pair(w / 2f / p.width * scale, h / 2f / p.height * scale)
    }
    else -> Pair(120f / p.width * scale, 120f / p.height * scale)
}

/** يرجع معرف أعلى طبقة (zIndex أكبر) تحت النقطة النسبية (nx, ny)، أو null. */
fun hitTest(p: Project, t: Long, nx: Float, ny: Float): String? {
    val candidates = p.layers.filter { it.isActiveAt(t) && it.shape != "fill" }.sortedByDescending { it.zIndex }
    for (l in candidates) {
        val st = l.stateAt(t)
        val (hw, hh) = l.halfExtents(p, st.scale)
        if (kotlin.math.abs(nx - st.x) <= hw && kotlin.math.abs(ny - st.y) <= hh) return l.id
    }
    return null
}

/** يحسب آخر زمن يُعرض فيه أي محتوى — لتحديد مدة المشروع تلقائياً. */
fun Project.contentEndMs(): Long = layers.maxOfOrNull { it.endMs } ?: 0L
