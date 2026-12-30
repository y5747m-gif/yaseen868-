package com.motionpro.model

/**
 * مكتبة الحركات الجاهزة. كل تأثير يولّد مفاتيح (keyframes) عادية،
 * يعني الطالب يقدر يفتحها ويعدّلها ويفهم بالظبط بتشتغل إزاي.
 */
object Presets {
    /** تأثيرات الدخول: تُطبَّق من بداية الطبقة. */
    val entrance: List<Pair<String, String>> = listOf(
        "fade" to "ظهور تدريجي",
        "slideUp" to "صعود",
        "zoom" to "تكبير",
        "pop" to "نطّة",
    )

    /** حركات مستمرة: تتكرر طول مدة الطبقة. */
    val loops: List<Pair<String, String>> = listOf(
        "float" to "طفو",
        "pulse" to "نبض",
        "spin" to "دوران",
        "shake" to "اهتزاز",
    )

    fun apply(layer: Layer, preset: String): Layer {
        val s = layer.startMs
        val e = layer.endMs
        val b = layer.transform
        val d = 600L.coerceAtMost((e - s) / 2).coerceAtLeast(100L)
        val kfs: List<Keyframe> = when (preset) {
            "fade" -> listOf(
                Keyframe(s, "opacity", 0f, "easeOut"),
                Keyframe(s + d, "opacity", layer.opacity),
            )
            "slideUp" -> listOf(
                Keyframe(s, "y", b.y + 0.15f, "easeOut"),
                Keyframe(s + d, "y", b.y),
            )
            "zoom" -> listOf(
                Keyframe(s, "scale", 0f, "easeOut"),
                Keyframe(s + d, "scale", b.scale),
            )
            "pop" -> listOf(
                Keyframe(s, "scale", 0.3f, "easeOut"),
                Keyframe(s + d / 2, "scale", b.scale * 1.15f, "easeInOut"),
                Keyframe(s + d, "scale", b.scale, "easeInOut"),
            )
            "float" -> loop("y", b.y, 0.02f, 1600L, s, e)
            "pulse" -> loop("scale", b.scale, b.scale * 0.08f, 800L, s, e)
            "spin" -> listOf(
                Keyframe(s, "rotation", b.rotation),
                Keyframe(e, "rotation", b.rotation + 360f),
            )
            "shake" -> loop("rotation", b.rotation, 6f, 150L, s, e)
            else -> return layer
        }
        val props = kfs.map { it.property }.toSet()
        return layer.copy(keyframes = layer.keyframes.filterNot { it.property in props } + kfs)
    }

    private fun loop(prop: String, base: Float, amp: Float, period: Long, s: Long, e: Long): List<Keyframe> {
        val out = mutableListOf<Keyframe>()
        var t = s
        var up = true
        while (t < e) {
            out += Keyframe(t, prop, if (up) base + amp else base - amp, "easeInOut")
            up = !up
            t += period
        }
        out += Keyframe(e, prop, base, "easeInOut")
        return out
    }
}
