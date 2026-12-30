package com.motionpro.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.border
import androidx.compose.material3.OutlinedTextField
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
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.motionpro.model.Layer
import com.motionpro.model.LayerType
import com.motionpro.model.Library
import com.motionpro.model.Presets
import com.motionpro.model.Project
import com.motionpro.model.Transform

/** مشروع تجريبي لتأثير واحد: يفتح في المحرر ويُطبَّق عليه الحركة مباشرة. */
fun effectDemo(presetKey: String, presetLabel: String): Project {
    val base = Library.shapeLayer("rect", 0, 4_000, 0.5f, 0.5f, 1f, Library.PURPLE, 1)
    val animated = Presets.apply(base.copy(name = presetLabel), presetKey)
    return Library.blank("تجربة: $presetLabel").copy(
        durationMs = 4_000L,
        layers = listOf(animated),
    )
}

/**
 * شاشة المكتبة: ثلاث قوائم منفصلة كما طُلب:
 *  - القوالب (جاهزة للتعديل والتصدير)
 *  - العناصر (أشكال جاهزة)
 *  - الحركات والتأثيرات (قائمة مستقلة)
 */
@Composable
fun LibraryScreen(
    initialTab: Int,
    onTemplate: (Library.Template) -> Unit,
    onShape: (String) -> Unit,
    onEffect: (String, String) -> Unit,
) {
    var tab by remember(initialTab) { mutableIntStateOf(initialTab) }
    var category by remember { mutableStateOf("الكل") }
    var query by remember { mutableStateOf("") }
    val tabs = listOf("القوالب", "العناصر", "الحركات والتأثيرات")

    Column(Modifier.fillMaxSize().padding(16.dp)) {
        Text("المكتبة", color = MP.Text, fontSize = 24.sp, fontWeight = FontWeight.ExtraBold)
        Spacer(Modifier.height(10.dp))
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            tabs.forEachIndexed { i, label ->
                Box(
                    Modifier
                        .weight(1f)
                        .clip(RoundedCornerShape(12.dp))
                        .background(if (tab == i) MP.Purple else MP.CardHi)
                        .clickable { tab = i }
                        .padding(vertical = 10.dp),
                    contentAlignment = Alignment.Center,
                ) {
                    Text(label, color = MP.Text, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                }
            }
        }
        Spacer(Modifier.height(10.dp))
        OutlinedTextField(
            value = query,
            onValueChange = { query = it },
            label = { Text("ابحث") },
            singleLine = true,
            modifier = Modifier.fillMaxWidth(),
        )
        Spacer(Modifier.height(8.dp))

        when (tab) {
            0 -> {
                Row(
                    Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    Library.categories.forEach { c ->
                        Box(
                            Modifier
                                .clip(RoundedCornerShape(20.dp))
                                .background(if (category == c) MP.Purple else MP.CardHi)
                                .clickable { category = c }
                                .padding(horizontal = 12.dp, vertical = 6.dp),
                        ) { Text(c, color = MP.Text, fontSize = 12.sp) }
                    }
                }
                Spacer(Modifier.height(10.dp))
                val list = Library.templates.filter {
                    (category == "الكل" || it.category == category) && (query.isBlank() || it.name.contains(query))
                }
                LazyVerticalGrid(
                    columns = GridCells.Fixed(2),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    items(list) { t ->
                        Column(
                            Modifier
                                .clip(RoundedCornerShape(16.dp))
                                .background(MP.Card)
                                .border(1.dp, MP.Stroke, RoundedCornerShape(16.dp))
                                .clickable { onTemplate(t) },
                        ) {
                            ProjectThumb(t.build(), 2_500L, Modifier.fillMaxWidth().height(160.dp))
                            Column(Modifier.padding(10.dp)) {
                                Text(t.name, color = MP.Text, fontWeight = FontWeight.Bold, fontSize = 13.sp, maxLines = 1)
                                Text(t.category, color = MP.Muted, fontSize = 11.sp)
                            }
                        }
                    }
                }
            }
            1 -> {
                val list = Library.shapes.filter { query.isBlank() || it.second.contains(query) }
                LazyVerticalGrid(
                    columns = GridCells.Fixed(3),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    items(list) { (id, label) ->
                        Column(
                            Modifier
                                .clip(RoundedCornerShape(16.dp))
                                .background(MP.Card)
                                .clickable { onShape(id) }
                                .padding(10.dp),
                            horizontalAlignment = Alignment.CenterHorizontally,
                        ) {
                            ShapeIcon(id, MP.Purple, Modifier.size(64.dp))
                            Spacer(Modifier.height(6.dp))
                            Text(label, color = MP.Text, fontSize = 12.sp)
                        }
                    }
                }
            }
            else -> {
                LazyColumn(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    item { Text("اضغط أي حركة لتفتح مشروع تجريبي فيه المربع بالحركة جاهزة.", color = MP.Muted, fontSize = 12.sp) }
                    item { Text("دخول", color = MP.Cyan, fontWeight = FontWeight.Bold) }
                    items(Presets.entrance.filter { query.isBlank() || it.second.contains(query) }) { (key, label) ->
                        EffectRow(label, "تأثير دخول: يبدأ العنصر من حالة مختلفة ثم يستقر") { onEffect(key, label) }
                    }
                    item { Text("حركات مستمرة", color = MP.Cyan, fontWeight = FontWeight.Bold) }
                    items(Presets.loops.filter { query.isBlank() || it.second.contains(query) }) { (key, label) ->
                        EffectRow(label, "حركة تتكرر طوال مدة الطبقة") { onEffect(key, label) }
                    }
                }
            }
        }
    }
}

@Composable
private fun EffectRow(title: String, desc: String, onClick: () -> Unit) {
    Column(
        Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(14.dp))
            .background(MP.Card)
            .clickable(onClick = onClick)
            .padding(14.dp),
    ) {
        Text(title, color = MP.Text, fontWeight = FontWeight.Bold, fontSize = 15.sp)
        Text(desc, color = MP.Muted, fontSize = 12.sp)
    }
}
