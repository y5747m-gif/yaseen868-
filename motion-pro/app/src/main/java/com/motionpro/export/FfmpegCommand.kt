package com.motionpro.export

import com.motionpro.model.LayerType
import com.motionpro.model.Project
import com.motionpro.model.stateAt

/**
 * يبني أمر FFmpeg من المشروع.
 *
 * الحدود الحالية (مذكورة صراحة):
 *  - الصور تُوضع بموقعها عند بداية الطبقة فقط (الحركة بالمفاتيح مش مترجمة لأمر FFmpeg بعد).
 *  - النص يحتاج ملف خط (fontFile) داخل التطبيق.
 *  - التنفيذ الفعلي يحتاج FFmpegKit، ومش متوصل في النسخة دي.
 *
 * pxScale: معامل تكبير/تصغير للدقة المستهدفة (مثلاً 4K = 2.0 على مشروع 1080).
 */
object FfmpegCommand {

    fun build(
        p: Project,
        output: String,
        fontFile: String,
        imagePaths: Map<String, String>,
        fps: Int = p.fps,
        pxScale: Float = 1f,
        crf: Int = 18,
    ): List<String> {
        val outW = (p.width * pxScale).toInt() and 0x7FFFFFFE
        val outH = (p.height * pxScale).toInt() and 0x7FFFFFFE
        val durSec = p.durationMs / 1000.0
        val bg = "0x" + (p.background and 0xFFFFFFL).toString(16).padStart(6, '0')
        val args = mutableListOf("-y", "-f", "lavfi", "-i", "color=c=$bg:s=${outW}x${outH}:r=$fps:d=$durSec")

        val filters = mutableListOf<String>()
        var current = "[0:v]"
        var inputIndex = 1
        var step = 0

        for (l in p.layers.sortedBy { it.zIndex }) {
            if (l.type != LayerType.TEXT && l.type != LayerType.IMAGE) continue
            val enable = "enable='between(t,${l.startMs / 1000.0},${l.endMs / 1000.0})'"
            val st = l.stateAt(l.startMs)
            val xPx = (st.x * outW).toInt()
            val yPx = (st.y * outH).toInt()
            val next = "[v$step]"

            if (l.type == LayerType.IMAGE) {
                val path = imagePaths[l.id] ?: continue
                args += listOf("-loop", "1", "-t", "$durSec", "-i", path)
                val w = (480 * pxScale * st.scale).toInt().coerceAtLeast(2) and 0x7FFFFFFE
                filters += "[$inputIndex:v]scale=$w:-2,format=rgba,colorchannelmixer=aa=${st.opacity}[img$step]"
                filters += "${current}[img$step]overlay=x=${xPx - w / 2}:y=${yPx - w / 2}:$enable$next"
                inputIndex++
            } else {
                val text = escape(l.text ?: "")
                val color = "0x" + (l.colorArgb and 0xFFFFFFL).toString(16).padStart(6, '0')
                val size = (l.fontSizeSp * pxScale * st.scale).toInt().coerceAtLeast(1)
                filters += "${current}drawtext=fontfile='$fontFile':text='$text':fontsize=$size:" +
                    "fontcolor=$color:x=$xPx-text_w/2:y=$yPx-text_h/2:$enable$next"
            }
            current = next
            step++
        }

        if (filters.isNotEmpty()) {
            args += listOf("-filter_complex", filters.joinToString(";"), "-map", current)
        } else {
            args += listOf("-map", "0:v")
        }
        args += listOf("-c:v", "libx264", "-preset", "medium", "-crf", "$crf", "-pix_fmt", "yuv420p", "-r", "$fps", "-an", output)
        return args
    }

    /** نص قابل للعرض والنسخ — بيوضح الأمر بالشكل اللي الطالب يقدر يجربه في سطر أوامر. */
    fun asShellString(args: List<String>): String = "ffmpeg " + args.joinToString(" ") { arg ->
        if (arg.any { it.isWhitespace() || it == ';' || it == '[' || it == '\'' }) "\"${arg.replace("\"", "\\\"")}\"" else arg
    }

    private fun escape(s: String): String = s
        .replace("\\", "\\\\")
        .replace(":", "\\:")
        .replace("'", "\\'")
        .replace("%", "\\%")
}
