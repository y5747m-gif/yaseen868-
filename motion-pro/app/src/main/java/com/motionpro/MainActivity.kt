package com.motionpro

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.Surface
import androidx.compose.ui.Modifier
import com.motionpro.model.ProjectRepo
import com.motionpro.ui.MP
import com.motionpro.ui.MotionProApp
import com.motionpro.ui.MotionProTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val repo = ProjectRepo(applicationContext)
        setContent {
            MotionProTheme {
                Surface(Modifier.fillMaxSize(), color = MP.Bg) {
                    MotionProApp(repo)
                }
            }
        }
    }
}
