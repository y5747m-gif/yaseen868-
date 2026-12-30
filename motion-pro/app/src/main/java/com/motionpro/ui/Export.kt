package com.motionpro.ui

import android.content.Intent
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.motionpro.export.FfmpegCommand
import com.motionpro.model.Project
import com.motionpro.model.ProjectRepo

/**
 * شاشة التصدير.
 * الحالة الحالية: إعدادات الدقة والـ FPS وأمر FFmpeg معاينة ومشاركة ملف المشروع (JSON).
 * الترميز الفعلي إلى MP4 يحتاج FFmpegKit ولم يُربط بعد — الشاشة بتقول ده صراحة.
 */
@Composable
fun ExportScreen(project: Project, onBack: () -> Unit) {
    val context = LocalContext.current
    var quality by remember { mutableIntStateOf(1) }
    var fps by remember { mutableIntStateOf(project.fps) }
    var showCommand by remember { mutableStateOf(false) }

    val qualities = listOf("720p" to 720, "1080p" to 1080, "2K" to 1440, "4K" to 2160)
    val shortSide = qualities[quality].second
    val portrait = project.height >= project.width
    val outW = if (portrait) shortSide else shortSide * project.width / project.height
    val outH = if (portrait) shortSide * project.height / project.width else shortSide
    val pxScale = outW.toFloat() / project.width

    val args = FfmpegCommand.build(
        project.copy(fps = fps),
        output = "${project.name}.mp4",
        fontFile = "/system/fonts/Roboto-Regular.ttf",
        imagePaths = emptyMap(),
        fps = fps,
        pxScale = pxScale,
    )
    val command = FfmpegCommand.asShellString(args)

    Column(
        Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            IconButton(onClick = onBack) {
                Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "رجوع", tint = MP.Text)
            }
            Text("تصدير الفيديو", color = MP.Text, fontSize = 22.sp, fontWeight = FontWeight.ExtraBold)
        }

        Column(
            Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(MP.Card).padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(4.dp),
        ) {
            Text(project.name, color = MP.Text, fontWeight = FontWeight.Bold)
            Text("الدقة: ${outW}×${outH} · المدة: ${project.durationMs / 1000} ث · الطبقات: ${project.layers.size}",
                color = MP.Muted, fontSize = 12.sp)
        }

        SettingTitle("الجودة")
        ChipRow(qualities.map { it.first }, quality) { quality = it }

        SettingTitle("معدل الإطارات")
        ChipRow(listOf("24", "30", "60"), listOf(24, 30, 60).indexOf(fps).coerceAtLeast(0)) {
            fps = listOf(24, 30, 60)[it]
        }

        SettingTitle("التنسيق")
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            FormatChip("MP4", selected = true, enabled = true)
            FormatChip("GIF — قريباً", selected = false, enabled = false)
            FormatChip("صورة — قريباً", selected = false, enabled = false)
        }

        Column(
            Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(MP.Card).padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            Text("حالة الترميز", color = MP.Cyan, fontWeight = FontWeight.Bold)
            Text(
                "الترميز الفعلي للفيديو (MP4) يحتاج مكتبة FFmpegKit وهي غير متصلة في هذه النسخة، " +
                    "فالتصدير بالفيديو لم يُنفَّذ بعد. تقدر تعاين أمر FFmpeg اللي هيتولد، أو تشارك ملف المشروع.",
                color = MP.Muted,
                fontSize = 13.sp,
            )
        }

        Box(
            Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(14.dp))
                .background(MP.CardHi)
                .clickable { showCommand = !showCommand }
                .padding(14.dp),
        ) {
            Text(
                if (showCommand) "إخفاء أمر FFmpeg" else "عرض أمر FFmpeg",
                color = MP.Text,
                fontWeight = FontWeight.Bold,
                modifier = Modifier.fillMaxWidth(),
            )
        }
        if (showCommand) {
            SelectionContainer {
                Text(
                    command,
                    color = MP.Muted,
                    fontSize = 11.sp,
                    modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(MP.Card).padding(12.dp),
                )
            }
        }

        Box(
            Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(14.dp))
                .background(MP.Grad)
                .clickable {
                    val json = ProjectRepo.toJson(project).toString(2)
                    val intent = Intent(Intent.ACTION_SEND).apply {
                        type = "application/json"
                        putExtra(Intent.EXTRA_SUBJECT, project.name)
                        putExtra(Intent.EXTRA_TEXT, json)
                    }
                    context.startActivity(Intent.createChooser(intent, "مشاركة المشروع"))
                }
                .padding(16.dp),
        ) {
            Text("مشاركة ملف المشروع (JSON)", color = Color.White, fontWeight = FontWeight.Bold, modifier = Modifier.fillMaxWidth())
        }
        Spacer(Modifier.height(40.dp))
    }
}

@Composable
private fun SettingTitle(text: String) {
    Text(text, color = MP.Text, fontWeight = FontWeight.Bold, fontSize = 15.sp)
}

@Composable
private fun ChipRow(labels: List<String>, selected: Int, onSelect: (Int) -> Unit) {
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        labels.forEachIndexed { i, label ->
            Box(
                Modifier
                    .clip(RoundedCornerShape(12.dp))
                    .background(if (i == selected) MP.Purple else MP.CardHi)
                    .clickable { onSelect(i) }
                    .padding(horizontal = 14.dp, vertical = 10.dp),
            ) {
                Text(label, color = MP.Text, fontWeight = FontWeight.Bold, fontSize = 13.sp)
            }
        }
    }
}

@Composable
private fun FormatChip(label: String, selected: Boolean, enabled: Boolean) {
    Box(
        Modifier
            .clip(RoundedCornerShape(12.dp))
            .background(if (selected) MP.Blue else MP.CardHi)
            .padding(horizontal = 12.dp, vertical = 10.dp),
    ) {
        Text(label, color = if (enabled) MP.Text else MP.Muted, fontSize = 12.sp)
    }
}
