package com.motionpro.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.height
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/** شعار موشن برو: مربع متدرج بمثلث تشغيل أبيض وخطوط حركة خلفه. */
@Composable
fun MotionLogo(size: Dp = 56.dp, modifier: Modifier = Modifier) {
    Canvas(modifier.size(size)) {
        val w = this.size.width
        val h = this.size.height
        drawRoundRect(
            brush = MP.Grad,
            cornerRadius = CornerRadius(w * 0.26f),
        )
        for (i in 0..2) {
            drawRoundRect(
                color = Color.White.copy(alpha = 0.35f - i * 0.09f),
                topLeft = Offset(w * 0.1f, h * (0.3f + i * 0.16f)),
                size = Size(w * (0.2f - i * 0.04f), h * 0.06f),
                cornerRadius = CornerRadius(h * 0.03f),
            )
        }
        val tri = Path().apply {
            moveTo(w * 0.42f, h * 0.28f)
            lineTo(w * 0.74f, h * 0.5f)
            lineTo(w * 0.42f, h * 0.72f)
            close()
        }
        drawPath(tri, Color.White)
    }
}

/** الاسم بالعربي والإنجليزي كما في الشعار المرجعي. */
@Composable
fun MotionWordmark() {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Row(verticalAlignment = Alignment.Bottom) {
            Text("موشن", color = MP.Text, fontWeight = FontWeight.ExtraBold, fontSize = 22.sp)
            Spacer(Modifier.width(4.dp))
            Text("PRO", color = MP.Purple, fontWeight = FontWeight.Black, fontSize = 22.sp)
        }
        Text("MOTION", color = MP.Muted, fontSize = 9.sp)
        Spacer(Modifier.height(0.dp))
    }
}
