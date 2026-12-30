package com.motionpro.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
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
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Star
import androidx.compose.material.icons.filled.List
import androidx.compose.material.icons.filled.Home
import androidx.compose.material3.Icon
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.text.TextMeasurer
import com.motionpro.model.Library
import com.motionpro.model.Project
import com.motionpro.model.isActiveAt
import com.motionpro.model.stateAt
import kotlin.math.min

/* ───────────────────────── الرئيسية ───────────────────────── */

@Composable
fun HomeScreen(
    projects: List<Project>,
    onNew: () -> Unit,
    onOpenProject: (Project) -> Unit,
    onTemplate: (Library.Template) -> Unit,
    onProjects: () -> Unit,
    onTemplates: () -> Unit,
    onElements: () -> Unit,
) {
    Column(
        Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 16.dp, vertical = 12.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            MotionLogo(44.dp)
            Spacer(Modifier.width(10.dp))
            MotionWordmark()
        }

        Column {
            Text("القوالب والعناصر", color = MP.Text, fontSize = 26.sp, fontWeight = FontWeight.ExtraBold)
            Text(
                "والنصوص المتحركة",
                style = TextStyle(brush = MP.Grad, fontSize = 26.sp, fontWeight = FontWeight.ExtraBold),
            )
            Spacer(Modifier.height(4.dp))
            Text("صمّم فيديوهات احترافية بسهولة وإبداع", color = MP.Muted, fontSize = 13.sp)
        }

        // بطاقة مشروع جديد
        Box(
            Modifier
                .fillMaxWidth()
                .height(140.dp)
                .clip(RoundedCornerShape(20.dp))
                .background(MP.Grad)
                .padding(18.dp),
        ) {
            Column(Modifier.align(Alignment.CenterEnd), horizontalAlignment = Alignment.End) {
                Text("مشروع جديد", color = Color.White, fontSize = 24.sp, fontWeight = FontWeight.ExtraBold)
                Text("ابدأ إبداعك الآن", color = Color.White.copy(alpha = 0.85f), fontSize = 13.sp)
                Spacer(Modifier.height(10.dp))
                Box(
                    Modifier
                        .clip(RoundedCornerShape(12.dp))
                        .background(Color.White)
                        .clickable(onClick = onNew)
                        .padding(horizontal = 14.dp, vertical = 8.dp),
                ) {
                    Text("+ إنشاء مشروع", color = MP.Purple, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                }
            }
        }

        // اختصارات
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceEvenly) {
            QuickAction("المشاريع", Icons.Filled.List, onProjects)
            QuickAction("قوالب جاهزة", Icons.Filled.Star, onTemplates)
            QuickAction("العناصر", Icons.Filled.Add, onElements)
            QuickAction("مشروع جديد", Icons.Filled.Add, onNew)
        }

        SectionTitle("قوالب مميزة", onAll = onTemplates)
        Row(
            Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Library.templates.forEach { t ->
                Box(
                    Modifier
                        .width(150.dp)
                        .clip(RoundedCornerShape(16.dp))
                        .background(MP.Card)
                        .border(1.dp, MP.Stroke, RoundedCornerShape(16.dp))
                        .clickable { onTemplate(t) },
                ) {
                    Column {
                        ProjectThumb(t.build(), 2_500L, Modifier.fillMaxWidth().height(170.dp))
                        Column(Modifier.padding(10.dp)) {
                            Text(t.name, color = MP.Text, fontWeight = FontWeight.Bold, fontSize = 13.sp, maxLines = 1)
                            Text(t.category, color = MP.Muted, fontSize = 11.sp)
                        }
                    }
                }
            }
        }

        if (projects.isNotEmpty()) {
            SectionTitle("مشاريعي الأخيرة", onAll = onProjects)
            Row(
                Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                projects.take(6).forEach { p ->
                    Box(
                        Modifier
                            .width(150.dp)
                            .clip(RoundedCornerShape(16.dp))
                            .background(MP.Card)
                            .clickable { onOpenProject(p) },
                    ) {
                        Column {
                            ProjectThumb(p, p.durationMs / 2, Modifier.fillMaxWidth().height(110.dp))
                            Text(p.name, color = MP.Text, fontSize = 12.sp, maxLines = 1, modifier = Modifier.padding(8.dp))
                        }
                    }
                }
            }
        }
        Spacer(Modifier.height(90.dp))
    }
}

@Composable
private fun QuickAction(label: String, icon: androidx.compose.ui.graphics.vector.ImageVector, onClick: () -> Unit) {
    Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.clickable(onClick = onClick)) {
        Box(
            Modifier
                .size(60.dp)
                .clip(CircleShape)
                .background(MP.CardHi)
                .border(1.dp, MP.Stroke, CircleShape),
            contentAlignment = Alignment.Center,
        ) {
            Icon(icon, contentDescription = label, tint = MP.Cyan)
        }
        Spacer(Modifier.height(6.dp))
        Text(label, color = MP.Text, fontSize = 11.sp)
    }
}

@Composable
private fun SectionTitle(title: String, onAll: () -> Unit) {
    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
        Text(title, color = MP.Text, fontWeight = FontWeight.Bold, fontSize = 17.sp)
        Spacer(Modifier.weight(1f))
        Text("عرض الكل", color = MP.Cyan, fontSize = 12.sp, modifier = Modifier.clickable(onClick = onAll))
    }
}

/* ───────────────────────── مشاريعي ───────────────────────── */

@Composable
fun ProjectsScreen(projects: List<Project>, onOpen: (Project) -> Unit, onDelete: (Project) -> Unit) {
    Column(Modifier.fillMaxSize().padding(16.dp)) {
        Text("مشاريعي", color = MP.Text, fontSize = 24.sp, fontWeight = FontWeight.ExtraBold)
        Spacer(Modifier.height(12.dp))
        if (projects.isEmpty()) {
            Text("لا توجد مشاريع بعد. ابدأ بمشروع جديد أو قالب جاهز.", color = MP.Muted, fontSize = 14.sp)
        } else {
            LazyColumn(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                items(projects, key = { it.id }) { p ->
                    Row(
                        Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(16.dp))
                            .background(MP.Card)
                            .clickable { onOpen(p) }
                            .padding(10.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        ProjectThumb(p, p.durationMs / 2, Modifier.size(96.dp, 64.dp).clip(RoundedCornerShape(10.dp)))
                        Spacer(Modifier.width(12.dp))
                        Column(Modifier.weight(1f)) {
                            Text(p.name, color = MP.Text, fontWeight = FontWeight.Bold, maxLines = 1)
                            Text(
                                "${p.layers.size} طبقة · ${p.durationMs / 1000} ث · ${p.width}×${p.height}",
                                color = MP.Muted,
                                fontSize = 12.sp,
                            )
                        }
                        OutlinedButton(onClick = { onDelete(p) }, shape = RoundedCornerShape(10.dp)) {
                            Text("حذف", color = MP.Danger, fontSize = 12.sp)
                        }
                    }
                }
            }
        }
    }
}

/* ───────────────────────── حسابي ───────────────────────── */

@Composable
fun AccountScreen(projectCount: Int) {
    Column(
        Modifier.fillMaxSize().padding(20.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        Spacer(Modifier.height(12.dp))
        Box(
            Modifier.size(84.dp).clip(CircleShape).background(MP.Grad),
            contentAlignment = Alignment.Center,
        ) {
            Icon(Icons.Filled.Person, contentDescription = null, tint = Color.White, modifier = Modifier.size(44.dp))
        }
        Text("مستخدم محلي", color = MP.Text, fontWeight = FontWeight.Bold, fontSize = 20.sp)
        Column(
            Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .background(MP.Card)
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Text("عدد المشاريع المحفوظة: $projectCount", color = MP.Text, fontSize = 14.sp)
            Text("كل المشاريع محفوظة على جهازك فقط.", color = MP.Muted, fontSize = 13.sp)
            Text("الإصدار 1.0.0", color = MP.Muted, fontSize = 13.sp)
        }
    }
}

/* ───────────────────────── صورة مصغرة للمشروع ───────────────────────── */

/** يرسم المشروع عند زمن t داخل مربع المصغرة، بنفس منطق المحرر. */
@Composable
fun ProjectThumb(p: Project, t: Long, modifier: Modifier) {
    val measurer = rememberTextMeasurer()
    Canvas(modifier) {
        drawProjectAt(p, t, measurer)
    }
}

private fun DrawScope.drawProjectAt(p: Project, t: Long, measurer: TextMeasurer) {
    val scale = min(size.width / p.width, size.height / p.height)
    val w = p.width * scale
    val h = p.height * scale
    val ox = (size.width - w) / 2f
    val oy = (size.height - h) / 2f
    withTransform({ translate(ox, oy) }) {
        drawRect(Color(p.background), size = Size(w, h))
        for (l in p.layers.sortedBy { it.zIndex }) {
            if (!l.isActiveAt(t)) continue
            drawLayer(l, l.stateAt(t), scale, null, measurer, w, h)
        }
    }
}

/* ───────────────────────── Sanity: أيقونة الشكل ───────────────────────── */

/** أيقونة لشكل من مكتبة الأشكال. */
@Composable
fun ShapeIcon(shape: String, color: Color, modifier: Modifier) {
    Canvas(modifier) {
        val b = min(size.width, size.height) * 0.6f
        withTransform({ translate(size.width / 2f, size.height / 2f) }) {
            drawShape(shape, b, color, 1f)
        }
    }
}
