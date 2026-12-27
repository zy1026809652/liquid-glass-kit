package com.liquidglasskit.v4

import android.graphics.RenderEffect
import android.graphics.RuntimeShader
import android.graphics.Shader
import android.os.Build
import android.view.View
import androidx.annotation.RequiresApi
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.asComposeRenderEffect
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

/**
 * Single-source-of-truth converged v4.0 "LAW" presets (matched to dist/presets-v4.json).
 */
data class LiquidGlassV4Config(
    val cornerRadius: Dp = 24.dp,
    val bezel: Float = 15f,
    val strength: Float = 1.0f,
    val dispersion: Float = 0.044f,
    val blurRadius: Float = 1.4f,
    val saturate: Float = 1.48f,
    val toneStrength: Float = 0.36f,
    val clarity: Float = 0.42f
) {
    companion object {
        val Pill = LiquidGlassV4Config(cornerRadius = 999.dp, bezel = 15f, strength = 1.0f, dispersion = 0.044f, blurRadius = 1.4f, saturate = 1.48f, toneStrength = 0.36f)
        val Regular = LiquidGlassV4Config(cornerRadius = 26.dp, bezel = 16f, strength = 0.92f, dispersion = 0.032f, blurRadius = 8.5f, saturate = 1.32f, toneStrength = 0.85f)
        val Dock = LiquidGlassV4Config(cornerRadius = 999.dp, bezel = 20f, strength = 1.0f, dispersion = 0.038f, blurRadius = 6.0f, saturate = 1.38f, toneStrength = 0.68f)
        val Lens = LiquidGlassV4Config(cornerRadius = 999.dp, bezel = 24f, strength = 0.88f, dispersion = 0.044f, blurRadius = 1.05f, saturate = 1.46f, toneStrength = 0.08f)
    }
}

/**
 * Jetpack Compose Drop-In Modifier (Android 13+ native Skia AGSL RuntimeShader;
 * gracefully falls back to hardware blur on Android 12).
 */
@Composable
fun Modifier.liquidGlassV4(
    agslSource: String,
    config: LiquidGlassV4Config = LiquidGlassV4Config.Pill,
    darkTheme: Boolean = isSystemInDarkTheme(),
    touchX: Float = -1f,
    touchY: Float = -1f,
    touchActive: Float = 0f
): Modifier {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return this

    val shader = remember(agslSource) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) RuntimeShader(agslSource) else null
    }

    return this.graphicsLayer {
        val w = size.width
        val h = size.height
        if (w < 4f || h < 4f) return@graphicsLayer

        val radiusPx = minOf(config.cornerRadius.toPx(), minOf(w, h) * 0.5f)
        val effBlur = config.blurRadius * (0.18f + (1.55f - 0.18f) * config.clarity)

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && shader != null) {
            shader.setFloatUniform("uSize", w, h)
            shader.setFloatUniform("uCornerRadius", radiusPx)
            shader.setFloatUniform("uBezel", config.bezel * density)
            shader.setFloatUniform("uStrength", config.strength)
            shader.setFloatUniform("uDispersion", config.dispersion)
            shader.setFloatUniform("uSaturate", config.saturate)
            shader.setFloatUniform("uToneStrength", config.toneStrength)
            shader.setFloatUniform("uClarity", config.clarity)
            shader.setFloatUniform("uDark", if (darkTheme) 1f else 0f)
            shader.setFloatUniform("uLightDir", -0.7071f, -0.7071f)
            shader.setFloatUniform("uTouchPos", touchX, touchY)
            shader.setFloatUniform("uTouchActive", touchActive)

            val agslEffect = RenderEffect.createRuntimeShaderEffect(shader, "content")
            renderEffect = if (effBlur > 0.25f) {
                val blurEffect = RenderEffect.createBlurEffect(effBlur * 0.5f * density, effBlur * 0.5f * density, Shader.TileMode.CLAMP)
                RenderEffect.createChainEffect(agslEffect, blurEffect).asComposeRenderEffect()
            } else {
                agslEffect.asComposeRenderEffect()
            }
        } else {
            renderEffect = RenderEffect
                .createBlurEffect(maxOf(1f, effBlur * density), maxOf(1f, effBlur * density), Shader.TileMode.CLAMP)
                .asComposeRenderEffect()
        }
        clip = true
    }
}

/**
 * Classic Android View helper (XML / Fragment projects).
 */
@RequiresApi(Build.VERSION_CODES.TIRAMISU)
object LiquidGlassViewHelper {
    fun apply(view: View, agslSource: String, config: LiquidGlassV4Config = LiquidGlassV4Config.Regular, darkTheme: Boolean = true) {
        view.post {
            val w = view.width.toFloat()
            val h = view.height.toFloat()
            if (w < 4f || h < 4f) return@post
            val d = view.resources.displayMetrics.density
            val shader = RuntimeShader(agslSource).apply {
                setFloatUniform("uSize", w, h)
                setFloatUniform("uCornerRadius", minOf(config.cornerRadius.value * d, minOf(w, h) * 0.5f))
                setFloatUniform("uBezel", config.bezel * d)
                setFloatUniform("uStrength", config.strength)
                setFloatUniform("uDispersion", config.dispersion)
                setFloatUniform("uSaturate", config.saturate)
                setFloatUniform("uToneStrength", config.toneStrength)
                setFloatUniform("uClarity", config.clarity)
                setFloatUniform("uDark", if (darkTheme) 1f else 0f)
                setFloatUniform("uLightDir", -0.7071f, -0.7071f)
                setFloatUniform("uTouchPos", -1f, -1f)
                setFloatUniform("uTouchActive", 0f)
            }
            view.setRenderEffect(RenderEffect.createRuntimeShaderEffect(shader, "content"))
        }
    }
}
