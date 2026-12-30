package com.motionpro.model

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.io.File

/**
 * حفظ المشاريع كملفات JSON داخل التطبيق. مش Room حالياً — الملف الواحد لكل مشروع أبسط
 * وأسهل في النسخ والتصدير، والحفظ التلقائي يتم كل 5 ثواني بعد آخر تعديل.
 */
class ProjectRepo(context: Context) {
    private val dir = File(context.filesDir, "projects").apply { mkdirs() }

    fun list(): List<Project> = dir.listFiles { f -> f.extension == "json" }
        ?.sortedByDescending { it.lastModified() }
        ?.mapNotNull { runCatching { fromJson(JSONObject(it.readText())) }.getOrNull() }
        ?: emptyList()

    fun save(p: Project) {
        File(dir, "${p.id}.json").writeText(toJson(p).toString())
    }

    fun delete(id: String) {
        File(dir, "$id.json").delete()
    }

    companion object {
        fun toJson(p: Project): JSONObject = JSONObject().apply {
            put("id", p.id)
            put("name", p.name)
            put("width", p.width)
            put("height", p.height)
            put("fps", p.fps)
            put("durationMs", p.durationMs)
            put("background", p.background)
            put("layers", JSONArray().apply { p.layers.forEach { put(layerToJson(it)) } })
        }

        fun fromJson(o: JSONObject): Project = Project(
            id = o.getString("id"),
            name = o.optString("name", "مشروع"),
            width = o.optInt("width", 1080),
            height = o.optInt("height", 1920),
            fps = o.optInt("fps", 30),
            durationMs = o.optLong("durationMs", 10_000L),
            background = o.optLong("background", 0xFF07091AL),
            layers = o.optJSONArray("layers")?.let { arr ->
                (0 until arr.length()).map { layerFromJson(arr.getJSONObject(it)) }
            } ?: emptyList(),
        )

        private fun layerToJson(l: Layer): JSONObject = JSONObject().apply {
            put("id", l.id)
            put("type", l.type.name)
            put("name", l.name)
            put("startMs", l.startMs)
            put("endMs", l.endMs)
            put("zIndex", l.zIndex)
            put("transform", JSONObject().apply {
                put("x", l.transform.x.toDouble())
                put("y", l.transform.y.toDouble())
                put("scale", l.transform.scale.toDouble())
                put("rotation", l.transform.rotation.toDouble())
            })
            put("keyframes", JSONArray().apply {
                l.keyframes.forEach { k ->
                    put(JSONObject().apply {
                        put("timeMs", k.timeMs)
                        put("property", k.property)
                        put("value", k.value.toDouble())
                        put("easing", k.easing)
                    })
                }
            })
            l.text?.let { put("text", it) }
            l.mediaUri?.let { put("mediaUri", it) }
            l.shape?.let { put("shape", it) }
            put("colorArgb", l.colorArgb)
            put("opacity", l.opacity.toDouble())
            put("fontSizeSp", l.fontSizeSp.toDouble())
            l.animationIn?.let { put("animationIn", it) }
            l.animationOut?.let { put("animationOut", it) }
        }

        private fun layerFromJson(o: JSONObject): Layer {
            val t = o.optJSONObject("transform") ?: JSONObject()
            val kfArr = o.optJSONArray("keyframes") ?: JSONArray()
            val kfs = (0 until kfArr.length()).map { i ->
                val k = kfArr.getJSONObject(i)
                Keyframe(
                    timeMs = k.getLong("timeMs"),
                    property = k.getString("property"),
                    value = k.getDouble("value").toFloat(),
                    easing = k.optString("easing", "linear"),
                )
            }
            return Layer(
                id = o.getString("id"),
                type = LayerType.valueOf(o.getString("type")),
                name = o.optString("name", ""),
                startMs = o.optLong("startMs", 0L),
                endMs = o.optLong("endMs", 1_000L),
                zIndex = o.optInt("zIndex", 0),
                transform = Transform(
                    x = t.optDouble("x", 0.5).toFloat(),
                    y = t.optDouble("y", 0.5).toFloat(),
                    scale = t.optDouble("scale", 1.0).toFloat(),
                    rotation = t.optDouble("rotation", 0.0).toFloat(),
                ),
                keyframes = kfs,
                text = o.optString("text", "").takeIf { o.has("text") },
                mediaUri = o.optString("mediaUri", "").takeIf { o.has("mediaUri") },
                shape = o.optString("shape", "").takeIf { o.has("shape") },
                colorArgb = o.optLong("colorArgb", 0xFF7C3AEDL),
                opacity = o.optDouble("opacity", 1.0).toFloat(),
                fontSizeSp = o.optDouble("fontSizeSp", 72.0).toFloat(),
                animationIn = o.optString("animationIn", "").takeIf { o.has("animationIn") },
                animationOut = o.optString("animationOut", "").takeIf { o.has("animationOut") },
            )
        }
    }
}
