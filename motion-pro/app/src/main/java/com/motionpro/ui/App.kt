package com.motionpro.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.width
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.List
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Star
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.text.font.FontWeight
import com.motionpro.model.EditorState
import com.motionpro.model.Library
import com.motionpro.model.Project
import com.motionpro.model.ProjectRepo
import kotlinx.coroutines.delay

/** الشاشات الرئيسية الأربع + زر الإنشاء في الوسط، بنفس ترتيب التصميم المرجعي. */
@Composable
fun MotionProApp(repo: ProjectRepo) {
    val projects = remember { mutableStateListOf<Project>().apply { addAll(repo.list()) } }
    var tab by rememberSaveable { mutableIntStateOf(0) }
    var libTab by rememberSaveable { mutableIntStateOf(0) }
    var editor by remember { mutableStateOf<EditorState?>(null) }
    var exporting by remember { mutableStateOf<Project?>(null) }

    fun persist(p: Project) {
        repo.save(p)
        val i = projects.indexOfFirst { it.id == p.id }
        if (i >= 0) projects[i] = p else projects.add(0, p)
    }

    fun openProject(p: Project) {
        editor = EditorState(p)
    }

    fun closeEditor() {
        editor?.let { persist(it.project) }
        editor = null
        exporting = null
    }

    val ed = editor
    val ex = exporting
    when {
        ed != null && ex != null -> ExportScreen(ex, onBack = { exporting = null })
        ed != null -> {
            // الحفظ التلقائي: بعد 5 ثواني من آخر تعديل
            LaunchedEffect(ed.project) {
                delay(5_000)
                persist(ed.project)
            }
            EditorScreen(ed, onBack = ::closeEditor, onExport = { exporting = ed.project })
        }
        else -> Box(Modifier.fillMaxSize().background(MP.Bg)) {
            Box(Modifier.fillMaxSize().padding(bottom = 84.dp)) {
                when (tab) {
                    0 -> HomeScreen(
                        projects = projects,
                        onNew = { openProject(Library.blank()) },
                        onOpenProject = ::openProject,
                        onTemplate = { openProject(it.build()) },
                        onProjects = { tab = 1 },
                        onTemplates = { libTab = 0; tab = 2 },
                        onElements = { libTab = 1; tab = 2 },
                    )
                    1 -> ProjectsScreen(
                        projects = projects,
                        onOpen = ::openProject,
                        onDelete = { p ->
                            repo.delete(p.id)
                            projects.remove(p)
                        },
                    )
                    2 -> LibraryScreen(
                        initialTab = libTab,
                        onTemplate = { openProject(it.build()) },
                        onShape = { openProject(Library.withShape(it)) },
                        onEffect = { key, label -> openProject(effectDemo(key, label)) },
                    )
                    else -> AccountScreen(projectCount = projects.size)
                }
            }
            BottomBar(
                current = tab,
                onTab = { tab = it },
                onCreate = { openProject(Library.blank()) },
                modifier = Modifier.align(Alignment.BottomCenter),
            )
        }
    }
}

@Composable
private fun BottomBar(
    current: Int,
    onTab: (Int) -> Unit,
    onCreate: () -> Unit,
    modifier: Modifier = Modifier,
) {
    Box(
        modifier
            .fillMaxWidth()
            .height(84.dp)
            .background(MP.Card)
            .navigationBarsPadding(),
    ) {
        Row(
            Modifier.fillMaxSize().padding(horizontal = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceAround,
        ) {
            NavItem("الرئيسية", Icons.Filled.Home, current == 0) { onTab(0) }
            NavItem("مشاريعي", Icons.Filled.List, current == 1) { onTab(1) }
            Spacer(Modifier.width(64.dp))
            NavItem("القوالب", Icons.Filled.Star, current == 2) { onTab(2) }
            NavItem("حسابي", Icons.Filled.Person, current == 3) { onTab(3) }
        }
        Box(
            Modifier
                .align(Alignment.TopCenter)
                .offset(y = (-22).dp)
                .size(60.dp)
                .clip(CircleShape)
                .background(MP.Grad)
                .clickable(onClick = onCreate),
            contentAlignment = Alignment.Center,
        ) {
            Icon(Icons.Filled.Add, contentDescription = "إنشاء", tint = Color.White, modifier = Modifier.size(30.dp))
        }
        Row(
            Modifier.align(Alignment.BottomCenter).padding(bottom = 4.dp),
            horizontalArrangement = Arrangement.Center,
        ) {
            Text("إنشاء", color = MP.Muted, fontSize = 10.sp)
        }
    }
}

@Composable
private fun NavItem(label: String, icon: ImageVector, selected: Boolean, onClick: () -> Unit) {
    Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        modifier = Modifier.clickable(onClick = onClick).padding(horizontal = 6.dp),
    ) {
        Icon(icon, contentDescription = label, tint = if (selected) MP.Cyan else MP.Muted, modifier = Modifier.size(22.dp))
        Text(
            label,
            color = if (selected) MP.Cyan else MP.Muted,
            fontSize = 10.sp,
            fontWeight = if (selected) FontWeight.Bold else FontWeight.Normal,
        )
    }
}
