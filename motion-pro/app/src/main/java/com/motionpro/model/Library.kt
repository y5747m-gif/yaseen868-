package com.motionpro.model

import java.util.UUID

/** مكتبة القوالب والأشكال. القوالب JSON-like: تُبنى من بيانات عادية يقدر الطالب يعدّلها. */
object Library {
    const val PURPLE = 0xFF7C3AEDL
    const val BLUE = 0xFF3B82F6L
    const val CYAN = 0xFF22D3EEL
    const val WHITE = 0xFFEDEBFFL

    val shapes: List<Pair<String, String>> = listOf(
        "rect" to "مربع",
        "circle" to "دائرة",
        "triangle" to "مثلث",
        "star" to "نجمة",
        "ring" to "حلقة",
        "line" to "خط",
    )

    data class Template(val id: String, val name: String, val category: String, val build: () -> Project)

    val categories = listOf("الكل", "افتتاحيات", "إعلانات", "نصوص", "عناصر")

    val templates: List<Template> = listOf(
        Template("intro", "انترو احترافي", "افتتاحيات") { intro() },
        Template("ad", "إعلان تجاري", "إعلانات") { ad() },
        Template("quote", "اقتباس متحرك", "نصوص") { quote() },
        Template("logo", "كشف شعار", "عناصر") { logo() },
    )

    fun newId(): String = UUID.randomUUID().toString()

    fun blank(name: String = "مشروع جديد"): Project =
        Project(newId(), name, 1080, 1920, 30, 10_000L, emptyList())

    /** مشروع جديد يحتوي عنصراً واحداً من نوع معين — يُستخدم من مكتبة العناصر. */
    fun withShape(shape: String): Project {
        val label = shapes.firstOrNull { it.first == shape }?.second ?: "شكل"
        val layer = Layer(
            id = newId(), type = LayerType.SHAPE, name = label, startMs = 0, endMs = 10_000,
            zIndex = 1, transform = Transform(0.5f, 0.5f, 1f, 0f), shape = shape, colorArgb = PURPLE,
        )
        return blank("عنصر: $label").copy(layers = listOf(layer))
    }

    fun textLayer(
        text: String, start: Long, end: Long, y: Float, size: Float,
        color: Long, z: Int, anim: String? = null,
    ): Layer {
        val base = Layer(
            id = newId(), type = LayerType.TEXT, name = text.take(14), startMs = start, endMs = end,
            zIndex = z, transform = Transform(0.5f, y, 1f, 0f), text = text,
            colorArgb = color, fontSizeSp = size,
        )
        return if (anim != null) Presets.apply(base, anim) else base
    }

    fun shapeLayer(
        shape: String, start: Long, end: Long, x: Float, y: Float, scale: Float,
        color: Long, z: Int, anim: String? = null,
    ): Layer {
        val base = Layer(
            id = newId(), type = LayerType.SHAPE, name = shape, startMs = start, endMs = end,
            zIndex = z, transform = Transform(x, y, scale, 0f), shape = shape, colorArgb = color,
        )
        return if (anim != null) Presets.apply(base, anim) else base
    }

    private fun bg(color: Long) = Layer(
        id = newId(), type = LayerType.SHAPE, name = "خلفية", startMs = 0, endMs = 10_000,
        zIndex = 0, shape = "fill", colorArgb = color,
    )

    private fun intro() = Project(
        newId(), "انترو احترافي", 1080, 1920, 30, 6_000L,
        listOf(
            shapeLayer("ring", 0, 6_000, 0.5f, 0.42f, 1.4f, CYAN, 1, "spin"),
            shapeLayer("circle", 200, 6_000, 0.5f, 0.42f, 0.5f, PURPLE, 2, "pop"),
            textLayer("موشن برو", 300, 6_000, 0.56f, 120f, WHITE, 3, "slideUp"),
            textLayer("Motion Graphics", 900, 6_000, 0.63f, 48f, CYAN, 4, "fade"),
        ),
    ).let { it.copy(layers = listOf(bg(0xFF07091AL)) + it.layers) }

    private fun ad() = Project(
        newId(), "إعلان تجاري", 1080, 1920, 30, 6_000L,
        listOf(
            textLayer("عرض خاص", 0, 6_000, 0.38f, 110f, WHITE, 2, "pop"),
            textLayer("خصم 50%", 500, 6_000, 0.5f, 150f, CYAN, 3, "zoom"),
            shapeLayer("star", 800, 6_000, 0.5f, 0.7f, 1.2f, PURPLE, 4, "pulse"),
            textLayer("اطلب الآن", 1_400, 6_000, 0.82f, 64f, WHITE, 5, "fade"),
        ),
    ).let { it.copy(layers = listOf(bg(0xFF111433L)) + it.layers) }

    private fun quote() = Project(
        newId(), "اقتباس متحرك", 1080, 1920, 30, 6_000L,
        listOf(
            textLayer("ابدأ الآن", 0, 6_000, 0.42f, 96f, WHITE, 2, "slideUp"),
            textLayer("ولا تنتظر الظروف", 700, 6_000, 0.54f, 64f, CYAN, 3, "fade"),
            shapeLayer("line", 300, 6_000, 0.5f, 0.5f, 1f, PURPLE, 1, "zoom"),
        ),
    ).let { it.copy(layers = listOf(bg(0xFF0B0E26L)) + it.layers) }

    private fun logo() = Project(
        newId(), "كشف شعار", 1080, 1080, 30, 5_000L,
        listOf(
            shapeLayer("circle", 0, 5_000, 0.5f, 0.45f, 1.1f, PURPLE, 1, "zoom"),
            shapeLayer("triangle", 400, 5_000, 0.5f, 0.45f, 0.6f, WHITE, 2, "pop"),
            textLayer("اسم علامتك", 1_000, 5_000, 0.75f, 80f, WHITE, 3, "slideUp"),
        ),
    ).let { it.copy(layers = listOf(bg(0xFF07091AL)) + it.layers) }
}
