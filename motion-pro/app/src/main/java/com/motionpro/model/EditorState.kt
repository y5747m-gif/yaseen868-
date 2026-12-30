package com.motionpro.model

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue

/**
 * حالة المحرر: المشروع الحالي + Undo/Redo (حد 60 خطوة) + المؤشر + الاختيار.
 * كل تعديل يمر عبر commit() عشان يتسجّل في التاريخ مرة واحدة.
 */
class EditorState(initial: Project) {
    var project by mutableStateOf(initial)
        private set

    var selectedId by mutableStateOf<String?>(null)
    var playheadMs by mutableLongStateOf(0L)
    var playing by mutableStateOf(false)

    /** dp لكل ميلي ثانية على الخط الزمني — يتحكم في التكبير والتصغير. */
    var dpPerMs by mutableFloatStateOf(0.12f)

    private val past = ArrayDeque<Project>()
    private val future = ArrayDeque<Project>()

    val canUndo: Boolean get() = past.isNotEmpty()
    val canRedo: Boolean get() = future.isNotEmpty()

    fun commit(transform: (Project) -> Project) {
        past.addLast(project)
        if (past.size > 60) past.removeFirst()
        future.clear()
        project = transform(project)
    }

    fun undo() {
        if (past.isEmpty()) return
        future.addLast(project)
        project = past.removeLast()
        if (selectedId != null && project.layers.none { it.id == selectedId }) selectedId = null
    }

    fun redo() {
        if (future.isEmpty()) return
        past.addLast(project)
        project = future.removeLast()
    }

    fun updateLayer(id: String, f: (Layer) -> Layer) = commit { p ->
        p.copy(layers = p.layers.map { if (it.id == id) f(it) else it })
    }

    /**
     * يكتب قيم الخصائص: لو للخاصية مفاتيح → يضيف مفتاح عند المؤشر (وده اللي بيخلي الحركة تتسجل).
     * لو مفيش مفاتيح → يعدّل القيمة الأساسية مباشرة.
     */
    fun setValues(id: String, values: Map<String, Float>) = updateLayer(id) { l ->
        val animated = values.keys.filter { k -> l.keyframes.any { it.property == k } }
        val plain = values.filterKeys { it !in animated }
        var out = l
        if (plain.isNotEmpty()) {
            out = out.copy(
                transform = applyTransform(out.transform, plain),
                opacity = plain["opacity"] ?: out.opacity,
            )
        }
        if (animated.isNotEmpty()) {
            out = out.copy(keyframes = animated.fold(out.keyframes) { acc, k ->
                upsert(acc, Keyframe(playheadMs, k, values.getValue(k), "easeInOut"))
            })
        }
        out
    }

    /** يضيف مفاتيح للخصائص عند المؤشر بالقيم الحالية (مثلاً: تسجيل الحالة الحالية). */
    fun addKeyframes(id: String, props: List<String>, easing: String) = updateLayer(id) { l ->
        val t = playheadMs
        val st = l.stateAt(t)
        val current = mapOf(
            "x" to st.x, "y" to st.y, "scale" to st.scale,
            "rotation" to st.rotation, "opacity" to st.opacity,
        )
        l.copy(keyframes = props.fold(l.keyframes) { acc, p ->
            upsert(acc, Keyframe(t, p, current.getValue(p), easing))
        })
    }

    fun clearKeyframes(id: String) = updateLayer(id) { it.copy(keyframes = emptyList()) }

    fun applyPreset(id: String, preset: String) = updateLayer(id) { Presets.apply(it, preset) }

    fun select(id: String?) {
        selectedId = id
    }

    fun addLayer(layer: Layer) {
        commit { p -> p.copy(layers = p.layers + layer) }
        selectedId = layer.id
    }

    fun deleteSelected() {
        val id = selectedId ?: return
        commit { p -> p.copy(layers = p.layers.filterNot { it.id == id }) }
        selectedId = null
    }

    fun duplicateSelected() {
        val src = project.layers.firstOrNull { it.id == selectedId } ?: return
        addLayer(
            src.copy(
                id = Library.newId(),
                name = src.name + " (نسخة)",
                zIndex = (project.layers.maxOfOrNull { it.zIndex } ?: 0) + 1,
            ),
        )
    }

    /** يحرّك الطبقة المختارة لأعلى أو لأسفل في الترتيب (zIndex). */
    fun reorderSelected(delta: Int) {
        val id = selectedId ?: return
        val sorted = project.layers.sortedBy { it.zIndex }
        val idx = sorted.indexOfFirst { it.id == id }
        val target = idx + delta
        if (idx < 0 || target !in sorted.indices) return
        val a = sorted[idx]
        val b = sorted[target]
        commit { p ->
            p.copy(layers = p.layers.map {
                when (it.id) {
                    a.id -> it.copy(zIndex = b.zIndex)
                    b.id -> it.copy(zIndex = a.zIndex)
                    else -> it
                }
            })
        }
    }

    fun setDuration(ms: Long) = commit { p -> p.copy(durationMs = ms.coerceIn(1_000L, 600_000L)) }

    fun setName(name: String) = commit { p -> p.copy(name = name) }

    fun setCanvas(width: Int, height: Int) = commit { p -> p.copy(width = width, height = height) }

    private fun upsert(list: List<Keyframe>, k: Keyframe): List<Keyframe> =
        list.filterNot { it.property == k.property && kotlin.math.abs(it.timeMs - k.timeMs) < 16 } + k

    private fun applyTransform(t: Transform, v: Map<String, Float>): Transform = t.copy(
        x = v["x"] ?: t.x,
        y = v["y"] ?: t.y,
        scale = v["scale"] ?: t.scale,
        rotation = v["rotation"] ?: t.rotation,
    )
}
