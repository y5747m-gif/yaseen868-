package com.motionpro.ui

import android.content.Intent
import android.graphics.BitmapFactory
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BoxWithConstraints
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Slider
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.OutlinedButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.TextMeasurer
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.motionpro.model.EditorState
import com.motionpro.model.Layer
import com.motionpro.model.LayerType
import com.motionpro.model.Library
import com.motionpro.model.Presets
import com.motionpro.model.Project
import com.motionpro.model.RenderState
import com.motionpro.model.halfExtents
import com.motionpro.model.hitTest
import com.motionpro.model.isActiveAt
import com.motionpro.model.stateAt
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.roundToInt
import kotlin.math.sin

private data class DragPreview(val id: String, val bx: Float, val by: Float, val dx: Float, val dy: Float)

@Composable
fun EditorScreen(ed: EditorState, onBack: () -> Unit, onExport: () -> Unit) {
    val context = LocalContext.current
    val project = ed.project
    val selected = project.layers.firstOrNull { it.id == ed.selectedId }

    val imagePicker = rememberLauncherForActivityResult(ActivityResultContracts.GetContent()) { uri: Uri? ->
        if (uri != null) {
            runCatching {
                context.contentResolver.takePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
            val s = ed.playheadMs
            ed.addLayer(
                Layer(
                    id = Library.newId(),
                    type = LayerType.IMAGE,
                    name = "صورة",
                    startMs = s,
                    endMs = (s + 3000).coerceAtMost(ed.project.durationMs).coerceAtLeast(s + 500),
                    zIndex = nextZ(ed.project),
                    mediaUri = uri.toString(),
                ),
            )
        }
    }

    // تشغيل المعاينة: يتحرك المؤشر حسب زمن الإطار الحقيقي
    LaunchedEffect(ed.playing) {
        if (!ed.playing) return@LaunchedEffect
        var last = withFrameNanos { it }
        while (ed.playing) {
            val now = withFrameNanos { it }
            val dtMs = (now - last) / 1_000_000L
            last = now
            val next = ed.playheadMs + dtMs
            if (next >= ed.project.durationMs) {
                ed.playheadMs = ed.project.durationMs
                ed.playing = false
            } else {
                ed.playheadMs = next
            }
        }
    }

    Column(
        Modifier
            .fillMaxSize()
            .background(MP.Bg)
            .statusBarsPadding()
            .navigationBarsPadding(),
    ) {
        EditorTopBar(ed, onBack, onExport)
        PreviewArea(ed, Modifier.weight(1f).fillMaxWidth())
        TransportBar(ed)
        AddBar(ed, onImage = { imagePicker.launch("image/*") })
        Timeline(ed, Modifier.fillMaxWidth().height(210.dp))
        Inspector(ed, selected, Modifier.fillMaxWidth().height(250.dp))
    }
}

@Composable
private fun EditorTopBar(ed: EditorState, onBack: () -> Unit, onExport: () -> Unit) {
    Row(
        Modifier.fillMaxWidth().padding(horizontal = 6.dp, vertical = 4.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        IconButton(onClick = onBack) {
            Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "رجوع", tint = MP.Text)
        }
        Column(Modifier.weight(1f)) {
            Text(
                ed.project.name,
                color = MP.Text,
                fontWeight = FontWeight.Bold,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            Text(
                "${ed.project.width}×${ed.project.height} · ${ed.project.fps} fps",
                color = MP.Muted,
                fontSize = 11.sp,
            )
        }
        TextButton(onClick = { ed.undo() }, enabled = ed.canUndo) {
            Text("تراجع", color = if (ed.canUndo) MP.Text else MP.Muted, fontSize = 12.sp)
        }
        TextButton(onClick = { ed.redo() }, enabled = ed.canRedo) {
            Text("إعادة", color = if (ed.canRedo) MP.Text else MP.Muted, fontSize = 12.sp)
        }
        Button(
            onClick = onExport,
            colors = ButtonDefaults.buttonColors(containerColor = MP.Purple),
            shape = RoundedCornerShape(12.dp),
        ) {
            Text("تصدير", fontWeight = FontWeight.Bold)
        }
    }
}

/* ───────────────────────── المعاينة ───────────────────────── */

@Composable
private fun PreviewArea(ed: EditorState, modifier: Modifier) {
    val project = ed.project
    val measurer = rememberTextMeasurer()
    val images = rememberImages(project)
    val edNow = rememberUpdatedState(ed)
    var drag by remember { mutableStateOf<DragPreview?>(null) }

    BoxWithConstraints(modifier.padding(12.dp), contentAlignment = Alignment.Center) {
        val ratio = project.width.toFloat() / project.height.toFloat()
        val cw = if (maxWidth / maxHeight > ratio) maxHeight * ratio else maxWidth
        val ch = cw / ratio
        Canvas(
            Modifier
                .size(cw, ch)
                .clip(RoundedCornerShape(10.dp))
                .border(1.dp, MP.Stroke, RoundedCornerShape(10.dp))
                .pointerInput(project.id) {
                    var bx = 0f
                    var by = 0f
                    var dx = 0f
                    var dy = 0f
                    var id: String? = null
                    detectDragGestures(
                        onDragStart = { off ->
                            val e = edNow.value
                            val hit = hitTest(e.project, e.playheadMs, off.x / size.width, off.y / size.height)
                            e.select(hit)
                            if (hit != null) {
                                val st = e.project.layers.first { it.id == hit }.stateAt(e.playheadMs)
                                id = hit
                                bx = st.x
                                by = st.y
                                dx = 0f
                                dy = 0f
                                drag = DragPreview(hit, bx, by, 0f, 0f)
                            }
                        },
                        onDrag = { change, amt ->
                            change.consume()
                            id?.let { h ->
                                dx += amt.x / size.width
                                dy += amt.y / size.height
                                drag = DragPreview(h, bx, by, dx, dy)
                            }
                        },
                        onDragEnd = {
                            id?.let { h -> edNow.value.setValues(h, mapOf("x" to bx + dx, "y" to by + dy)) }
                            id = null
                            drag = null
                        },
                        onDragCancel = {
                            id = null
                            drag = null
                        },
                    )
                },
        ) {
            drawRect(Color(project.background))
            val k = size.width / project.width
            val t = ed.playheadMs
            val live = drag
            for (l in project.layers.sortedBy { it.zIndex }) {
                if (!l.isActiveAt(t)) continue
                var st = l.stateAt(t)
                if (live != null && live.id == l.id) st = st.copy(x = live.bx + live.dx, y = live.by + live.dy)
                drawLayer(l, st, k, images[l.id], measurer, size.width, size.height)
            }
            val sl = project.layers.firstOrNull { it.id == ed.selectedId && it.isActiveAt(t) }
            if (sl != null) {
                var st = sl.stateAt(t)
                if (live != null && live.id == sl.id) st = st.copy(x = live.bx + live.dx, y = live.by + live.dy)
                val (hw, hh) = sl.halfExtents(project, st.scale)
                drawRect(
                    MP.Cyan,
                    topLeft = Offset((st.x - hw) * size.width, (st.y - hh) * size.height),
                    size = Size(2f * hw * size.width, 2f * hh * size.height),
                    style = Stroke(width = 2.dp.toPx()),
                )
            }
        }
    }
}

@Composable
private fun rememberImages(project: Project): Map<String, ImageBitmap> {
    val context = LocalContext.current
    val uris = project.layers.filter { it.type == LayerType.IMAGE || it.type == LayerType.VIDEO }
        .map { it.id to it.mediaUri }
    return remember(uris) {
        uris.mapNotNull { (id, uri) ->
            if (uri == null) return@mapNotNull null
            val bmp = runCatching {
                context.contentResolver.openInputStream(Uri.parse(uri))?.use { BitmapFactory.decodeStream(it) }
            }.getOrNull()
            bmp?.let { id to it.asImageBitmap() }
        }.toMap()
    }
}

internal fun DrawScope.drawLayer(
    l: Layer,
    st: RenderState,
    k: Float,
    img: ImageBitmap?,
    measurer: TextMeasurer,
    cw: Float,
    ch: Float,
) {
    val color = Color(l.colorArgb)
    if (l.type == LayerType.SHAPE && l.shape == "fill") {
        drawRect(color, alpha = st.opacity)
        return
    }
    withTransform({
        translate(st.x * cw, st.y * ch)
        rotate(st.rotation, Offset.Zero)
        scale(st.scale, st.scale, Offset.Zero)
    }) {
        when (l.type) {
            LayerType.TEXT -> {
                val tl = measurer.measure(
                    text = AnnotatedString(l.text ?: ""),
                    style = TextStyle(
                        color = color,
                        fontSize = (l.fontSizeSp * k / density).sp,
                        fontWeight = FontWeight.ExtraBold,
                        textAlign = TextAlign.Center,
                    ),
                )
                drawText(
                    tl,
                    color = color,
                    topLeft = Offset(-tl.size.width / 2f, -tl.size.height / 2f),
                    alpha = st.opacity,
                )
            }
            LayerType.IMAGE, LayerType.VIDEO -> {
                if (img != null) {
                    val w = 480f * k
                    val h = w * img.height / img.width
                    drawImage(
                        img,
                        dstOffset = IntOffset((-w / 2f).roundToInt(), (-h / 2f).roundToInt()),
                        dstSize = IntSize(w.roundToInt(), h.roundToInt()),
                        alpha = st.opacity,
                    )
                }
            }
            LayerType.SHAPE, LayerType.AUDIO -> drawShape(l.shape ?: "rect", 240f * k, color, st.opacity)
        }
    }
}

/** يرسم شكلاً مركزه (0,0) داخل transform الحالي. b = الحجم الأساسي بالبكسل. */
fun DrawScope.drawShape(shape: String, b: Float, color: Color, alpha: Float) {
    val h = b / 2f
    when (shape) {
        "circle" -> drawCircle(color, radius = h, center = Offset.Zero, alpha = alpha)
        "ring" -> drawCircle(color, radius = h, center = Offset.Zero, alpha = alpha, style = Stroke(width = b * 0.08f))
        "triangle" -> drawPath(
            Path().apply { moveTo(0f, -h); lineTo(h, h); lineTo(-h, h); close() },
            color,
            alpha = alpha,
        )
        "star" -> drawPath(starPath(h, h * 0.45f), color, alpha = alpha)
        "line" -> drawRect(color, topLeft = Offset(-h, -b * 0.02f), size = Size(b, b * 0.04f), alpha = alpha)
        else -> drawRect(color, topLeft = Offset(-h, -h), size = Size(b, b), alpha = alpha)
    }
}

private fun starPath(outer: Float, inner: Float): Path = Path().apply {
    for (i in 0 until 10) {
        val r = if (i % 2 == 0) outer else inner
        val a = -PI / 2 + i * PI / 5
        val x = (cos(a) * r).toFloat()
        val y = (sin(a) * r).toFloat()
        if (i == 0) moveTo(x, y) else lineTo(x, y)
    }
    close()
}

/* ───────────────────────── التحكم والإضافة ───────────────────────── */

@Composable
private fun TransportBar(ed: EditorState) {
    val dur = ed.project.durationMs.coerceAtLeast(1L)
    Row(
        Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 2.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Button(
            onClick = {
                if (!ed.playing && ed.playheadMs >= dur) ed.playheadMs = 0L
                ed.playing = !ed.playing
            },
            colors = ButtonDefaults.buttonColors(containerColor = MP.Blue),
            contentPadding = PaddingValues(0.dp),
            modifier = Modifier.size(42.dp),
            shape = CircleShape,
        ) {
            Icon(
                if (ed.playing) Icons.Filled.Pause else Icons.Filled.PlayArrow,
                contentDescription = if (ed.playing) "إيقاف" else "تشغيل",
                tint = Color.White,
            )
        }
        Spacer(Modifier.width(8.dp))
        Text(
            "${formatTime(ed.playheadMs)} / ${formatTime(dur)}",
            color = MP.Text,
            fontSize = 12.sp,
            fontWeight = FontWeight.Bold,
        )
        Slider(
            value = (ed.playheadMs.toFloat() / dur).coerceIn(0f, 1f),
            onValueChange = {
                ed.playing = false
                ed.playheadMs = (it * dur).toLong()
            },
            modifier = Modifier.weight(1f).padding(horizontal = 8.dp),
        )
    }
}

@Composable
private fun AddBar(ed: EditorState, onImage: () -> Unit) {
    Row(
        Modifier
            .fillMaxWidth()
            .horizontalScroll(rememberScrollState())
            .padding(horizontal = 8.dp, vertical = 4.dp),
        horizontalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        Chip("+ نص") { addText(ed) }
        Chip("+ مستطيل") { addShape(ed, "rect") }
        Chip("+ دائرة") { addShape(ed, "circle") }
        Chip("+ نجمة") { addShape(ed, "star") }
        Chip("+ صورة", onClick = onImage)
        Chip("حذف") { ed.deleteSelected() }
    }
}

private fun nextZ(p: Project): Int = (p.layers.maxOfOrNull { it.zIndex } ?: 0) + 1

private fun addText(ed: EditorState) {
    val p = ed.project
    val s = ed.playheadMs
    val e = (s + 3000).coerceAtMost(p.durationMs).coerceAtLeast(s + 500)
    ed.addLayer(Library.textLayer("نص جديد", s, e, 0.5f, 72f, Library.WHITE, nextZ(p)))
}

private fun addShape(ed: EditorState, shape: String) {
    val p = ed.project
    val s = ed.playheadMs
    val e = (s + 3000).coerceAtMost(p.durationMs).coerceAtLeast(s + 500)
    ed.addLayer(Library.shapeLayer(shape, s, e, 0.5f, 0.5f, 1f, Library.PURPLE, nextZ(p)))
}

/* ───────────────────────── الخط الزمني ───────────────────────── */

@Composable
private fun Timeline(ed: EditorState, modifier: Modifier) {
    val p = ed.project
    val totalDp = (p.durationMs * ed.dpPerMs).dp
    val hScroll = rememberScrollState()
    val vScroll = rememberScrollState()
    Column(modifier.background(MP.Card)) {
        Row(
            Modifier.fillMaxWidth().padding(horizontal = 8.dp, vertical = 2.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text("الخط الزمني", color = MP.Text, fontWeight = FontWeight.Bold, fontSize = 13.sp)
            Spacer(Modifier.weight(1f))
            Text("تكبير", color = MP.Muted, fontSize = 11.sp)
            TextButton(onClick = { ed.dpPerMs = (ed.dpPerMs * 0.8f).coerceAtLeast(0.02f) }) {
                Text("−", color = MP.Text, fontSize = 16.sp)
            }
            TextButton(onClick = { ed.dpPerMs = (ed.dpPerMs * 1.25f).coerceAtMost(1f) }) {
                Text("+", color = MP.Text, fontSize = 16.sp)
            }
        }
        Box(Modifier.fillMaxWidth().weight(1f).horizontalScroll(hScroll)) {
            Column(Modifier.width(totalDp + 60.dp).padding(start = 8.dp).verticalScroll(vScroll)) {
                Ruler(ed, totalDp)
                p.layers.sortedByDescending { it.zIndex }.forEach { TrackRow(ed, it) }
            }
            // مؤشر التشغيل: يتحرك مع المحتوى
            Box(
                Modifier
                    .offset(x = 8.dp + (ed.playheadMs * ed.dpPerMs).dp)
                    .width(2.dp)
                    .fillMaxHeight()
                    .background(MP.Cyan),
            )
        }
    }
}

@Composable
private fun Ruler(ed: EditorState, width: Dp) {
    val measurer = rememberTextMeasurer()
    val total = ed.project.durationMs
    Canvas(
        Modifier
            .width(width)
            .height(22.dp)
            .pointerInput(ed.dpPerMs) {
                detectTapGestures { off ->
                    ed.playing = false
                    ed.playheadMs = (off.x / density / ed.dpPerMs).toLong().coerceIn(0L, total)
                }
            },
    ) {
        var t = 0L
        while (t <= total) {
            val x = t * ed.dpPerMs * density
            val major = t % 1000L == 0L
            drawLine(
                MP.Muted,
                Offset(x, if (major) 0f else size.height * 0.5f),
                Offset(x, size.height),
                strokeWidth = 1f,
            )
            if (major) {
                val tl = measurer.measure(
                    text = AnnotatedString("${t / 1000}s"),
                    style = TextStyle(color = MP.Muted, fontSize = 9.sp),
                )
                drawText(tl, topLeft = Offset(x + 2f, 0f))
            }
            t += 500L
        }
    }
}

@Composable
private fun TrackRow(ed: EditorState, l: Layer) {
    val selected = ed.selectedId == l.id
    val pxDp = ed.dpPerMs
    val color = when (l.type) {
        LayerType.TEXT -> MP.Cyan
        LayerType.IMAGE, LayerType.VIDEO -> MP.Blue
        else -> MP.Purple
    }
    var preview by remember(l.id) { mutableStateOf<Pair<Long, Long>?>(null) }
    val (s, e) = preview ?: (l.startMs to l.endMs)

    Box(Modifier.height(44.dp).padding(vertical = 4.dp)) {
        Box(
            Modifier
                .offset(x = (s * pxDp).dp)
                .width(((e - s) * pxDp).coerceAtLeast(12f).dp)
                .height(36.dp)
                .clip(RoundedCornerShape(8.dp))
                .background(color.copy(alpha = if (selected) 1f else 0.7f))
                .border(if (selected) 2.dp else 0.dp, Color.White, RoundedCornerShape(8.dp))
                .pointerInput(l.id, l.startMs, l.endMs, pxDp) {
                    var mode = 0 // 1 = نقل، 2 = قص البداية، 3 = قص النهاية
                    var acc = 0f
                    detectDragGestures(
                        onDragStart = { off ->
                            val edge = 14.dp.toPx()
                            mode = when {
                                off.x < edge -> 2
                                off.x > size.width - edge -> 3
                                else -> 1
                            }
                            acc = 0f
                            ed.select(l.id)
                            preview = l.startMs to l.endMs
                        },
                        onDrag = { change, amt ->
                            change.consume()
                            acc += amt.x
                            val dms = (acc / density / pxDp).toLong()
                            preview = when (mode) {
                                1 -> {
                                    val ns = (l.startMs + dms).coerceAtLeast(0L)
                                    ns to (ns + (l.endMs - l.startMs))
                                }
                                2 -> (l.startMs + dms).coerceIn(0L, l.endMs - 100L) to l.endMs
                                else -> l.startMs to (l.endMs + dms).coerceAtLeast(l.startMs + 100L)
                            }
                        },
                        onDragEnd = {
                            val pv = preview
                            if (pv != null) {
                                val shift = if (mode == 1) pv.first - l.startMs else 0L
                                ed.updateLayer(l.id) { cur ->
                                    cur.copy(
                                        startMs = pv.first,
                                        endMs = pv.second,
                                        keyframes = if (shift == 0L) cur.keyframes
                                        else cur.keyframes.map { it.copy(timeMs = it.timeMs + shift) },
                                    )
                                }
                            }
                            preview = null
                        },
                        onDragCancel = { preview = null },
                    )
                },
        ) {
            Text(
                l.name,
                color = Color.White,
                fontSize = 11.sp,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
                modifier = Modifier.padding(horizontal = 10.dp).align(Alignment.CenterStart),
            )
            // علامات المفاتيح: كل ◆ يمثل مفتاح حركة عند هذا الزمن
            l.keyframes.map { it.timeMs }.distinct().filter { it in s..e }.forEach { kt ->
                Box(
                    Modifier
                        .align(Alignment.BottomStart)
                        .offset(x = ((kt - s) * pxDp).dp - 4.dp, y = (-3).dp)
                        .size(8.dp)
                        .rotate(45f)
                        .background(Color.White),
                )
            }
        }
    }
}

/* ───────────────────────── لوحة الخصائص ───────────────────────── */

@Composable
private fun Inspector(ed: EditorState, sel: Layer?, modifier: Modifier) {
    Column(
        modifier
            .background(MP.Card)
            .verticalScroll(rememberScrollState())
            .padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        if (sel == null) ProjectPanel(ed) else LayerPanel(ed, sel)
    }
}

@Composable
private fun ProjectPanel(ed: EditorState) {
    val p = ed.project
    Text("إعدادات المشروع", color = MP.Text, fontWeight = FontWeight.Bold)
    OutlinedTextField(
        value = p.name,
        onValueChange = { ed.setName(it) },
        label = { Text("اسم المشروع") },
        singleLine = true,
        modifier = Modifier.fillMaxWidth(),
    )
    Text("المدة: ${p.durationMs / 1000} ثانية", color = MP.Muted, fontSize = 12.sp)
    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
        Chip("−1 ث") { ed.setDuration(p.durationMs - 1000) }
        Chip("+1 ث") { ed.setDuration(p.durationMs + 1000) }
    }
    Text("الأبعاد", color = MP.Muted, fontSize = 12.sp)
    Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
        Chip("9:16 عمودي", selected = p.width * 16 == p.height * 9) { ed.setCanvas(1080, 1920) }
        Chip("16:9 أفقي", selected = p.width * 9 == p.height * 16) { ed.setCanvas(1920, 1080) }
        Chip("1:1 مربع", selected = p.width == p.height) { ed.setCanvas(1080, 1080) }
        Chip("4:5 بوست", selected = p.width * 5 == p.height * 4) { ed.setCanvas(1080, 1350) }
    }
    Text(
        "اختر طبقة من الكانفس أو الخط الزمني لتعديلها. الحركة تُسجَّل كمفاتيح عند المؤشر.",
        color = MP.Muted,
        fontSize = 12.sp,
    )
}

@Composable
private fun LayerPanel(ed: EditorState, l: Layer) {
    val st = l.stateAt(ed.playheadMs)
    var easing by remember { mutableStateOf("easeInOut") }

    Row(verticalAlignment = Alignment.CenterVertically) {
        Text(l.name, color = MP.Text, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f), maxLines = 1)
        TextButton(onClick = { ed.duplicateSelected() }) { Text("نسخ", color = MP.Text, fontSize = 12.sp) }
        TextButton(onClick = { ed.reorderSelected(1) }) { Text("أمام", color = MP.Text, fontSize = 12.sp) }
        TextButton(onClick = { ed.reorderSelected(-1) }) { Text("خلف", color = MP.Text, fontSize = 12.sp) }
    }

    if (l.type == LayerType.TEXT) {
        OutlinedTextField(
            value = l.text ?: "",
            onValueChange = { v -> ed.updateLayer(l.id) { it.copy(text = v, name = v.take(14)) } },
            label = { Text("النص") },
            modifier = Modifier.fillMaxWidth(),
        )
        PropSlider("حجم الخط", l.fontSizeSp, 16f..220f) { v -> ed.updateLayer(l.id) { it.copy(fontSizeSp = v) } }
    }

    if (l.type == LayerType.TEXT || l.type == LayerType.SHAPE) {
        Text("اللون", color = MP.Muted, fontSize = 12.sp)
        Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            MP.Palette.forEach { c ->
                val argb = c.toArgb().toLong() and 0xFFFFFFFFL
                Box(
                    Modifier
                        .size(30.dp)
                        .clip(CircleShape)
                        .background(c)
                        .border(
                            if (l.colorArgb == argb) 3.dp else 1.dp,
                            if (l.colorArgb == argb) Color.White else MP.Stroke,
                            CircleShape,
                        )
                        .clickable { ed.updateLayer(l.id) { it.copy(colorArgb = argb) } },
                )
            }
        }
    }

    Text("الموضع والشكل (عند المؤشر ${formatTime(ed.playheadMs)})", color = MP.Muted, fontSize = 12.sp)
    PropSlider("X", st.x, 0f..1f) { ed.setValues(l.id, mapOf("x" to it)) }
    PropSlider("Y", st.y, 0f..1f) { ed.setValues(l.id, mapOf("y" to it)) }
    PropSlider("الحجم", st.scale, 0.1f..3f) { ed.setValues(l.id, mapOf("scale" to it)) }
    PropSlider("الدوران", st.rotation, -180f..180f) { ed.setValues(l.id, mapOf("rotation" to it)) }
    PropSlider("الشفافية", st.opacity, 0f..1f) { ed.setValues(l.id, mapOf("opacity" to it)) }

    Text("تأثيرات الدخول (من مكتبة الحركات)", color = MP.Muted, fontSize = 12.sp)
    Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
        Presets.entrance.forEach { (key, label) -> Chip(label) { ed.applyPreset(l.id, key) } }
    }
    Text("حركات مستمرة", color = MP.Muted, fontSize = 12.sp)
    Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
        Presets.loops.forEach { (key, label) -> Chip(label) { ed.applyPreset(l.id, key) } }
    }

    Text("المفاتيح: ${l.keyframes.size} (منحنى الانتقال)", color = MP.Muted, fontSize = 12.sp)
    Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
        listOf(
            "linear" to "خطي",
            "easeIn" to "تسارع",
            "easeOut" to "تباطؤ",
            "easeInOut" to "تنعيم",
        ).forEach { (key, label) -> Chip(label, selected = easing == key) { easing = key } }
    }
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        OutlinedButton(
            onClick = {
                ed.addKeyframes(l.id, listOf("x", "y", "scale", "rotation", "opacity"), easing)
            },
            shape = RoundedCornerShape(12.dp),
        ) {
            Text("◆ مفتاح عند المؤشر", color = MP.Text, fontSize = 12.sp)
        }
        OutlinedButton(onClick = { ed.clearKeyframes(l.id) }, shape = RoundedCornerShape(12.dp)) {
            Text("مسح المفاتيح", color = MP.Danger, fontSize = 12.sp)
        }
    }
}

@Composable
private fun PropSlider(label: String, value: Float, range: ClosedFloatingPointRange<Float>, onCommit: (Float) -> Unit) {
    var local by remember(value) { mutableStateOf<Float?>(null) }
    Row(verticalAlignment = Alignment.CenterVertically) {
        Text(label, color = MP.Text, fontSize = 12.sp, modifier = Modifier.widthIn(min = 64.dp))
        Slider(
            value = (local ?: value).coerceIn(range.start, range.endInclusive),
            onValueChange = { local = it },
            onValueChangeFinished = {
                local?.let(onCommit)
                local = null
            },
            valueRange = range,
            modifier = Modifier.weight(1f),
        )
        Text(
            String.format("%.2f", local ?: value),
            color = MP.Muted,
            fontSize = 11.sp,
            modifier = Modifier.width(48.dp),
        )
    }
}

@Composable
private fun Chip(text: String, selected: Boolean = false, onClick: () -> Unit) {
    Box(
        Modifier
            .clip(RoundedCornerShape(20.dp))
            .background(if (selected) MP.Purple else MP.CardHi)
            .clickable(onClick = onClick)
            .padding(horizontal = 12.dp, vertical = 7.dp),
    ) {
        Text(text, color = MP.Text, fontSize = 12.sp)
    }
}

private fun formatTime(ms: Long): String {
    val s = ms / 1000
    val tenth = (ms % 1000) / 100
    return String.format("%d:%02d.%d", s / 60, s % 60, tenth)
}
