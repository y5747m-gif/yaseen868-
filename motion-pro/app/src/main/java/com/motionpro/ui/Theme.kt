package com.motionpro.ui

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.platform.LocalLayoutDirection

object MP {
    val Bg = Color(0xFF07091A)
    val Card = Color(0xFF111433)
    val CardHi = Color(0xFF1A1F4A)
    val Stroke = Color(0x335B5BD6)
    val Purple = Color(0xFF7C3AED)
    val Blue = Color(0xFF3B82F6)
    val Cyan = Color(0xFF22D3EE)
    val Text = Color(0xFFEDEBFF)
    val Muted = Color(0xFF8E92B8)
    val Danger = Color(0xFFF87171)
    val Grad: Brush = Brush.linearGradient(listOf(Purple, Blue, Cyan))
    val Palette = listOf(
        Color(0xFF7C3AED), Color(0xFF3B82F6), Color(0xFF22D3EE),
        Color(0xFFFFFFFF), Color(0xFFF59E0B), Color(0xFFF43F5E),
    )
}

@Composable
fun MotionProTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = darkColorScheme(
            primary = MP.Purple,
            secondary = MP.Cyan,
            tertiary = MP.Blue,
            background = MP.Bg,
            surface = MP.Card,
            onBackground = MP.Text,
            onSurface = MP.Text,
            onPrimary = Color.White,
        ),
    ) {
        // الواجهة كلها RTL لأن المستخدم عربي
        CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
            content()
        }
    }
}
