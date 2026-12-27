package com.liquidglasskit.v7

import android.graphics.RenderEffect
import android.graphics.RuntimeShader
import android.graphics.Shader
import android.os.Build
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asComposeRenderEffect
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

/**
 * Single-source-of-truth v7.1.0 presets & static Monet-inspired palettes (matched to dist/presets-v7.json).
 */
data class LiquidGlassV7Config(
    val cornerRadius: Dp = 24.dp,
    val bezel: Float = 15f,
    val strength: Float = 1.0f,
    val dispersion: Float = 0.044f,
    val blurRadius: Float = 1.8f,
    val saturate: Float = 1.48f,
    val toneStrength: Float = 0.36f,
    val clarity: Float = 0.42f,
    val monetDarkTint: Color = Color(0x3D121824),
    val monetLightTint: Color = Color(0x42F4F6FA)
) {
    companion object {
        val Pill    = LiquidGlassV7Config(cornerRadius = 999.dp, bezel = 15f, strength = 1.00f, dispersion = 0.044f, blurRadius = 1.8f, saturate = 1.48f, toneStrength = 0.36f)
        val Regular = LiquidGlassV7Config(cornerRadius = 26.dp,  bezel = 16f, strength = 0.92f, dispersion = 0.032f, blurRadius = 8.5f, saturate = 1.32f, toneStrength = 0.85f)
        val Dock    = LiquidGlassV7Config(cornerRadius = 999.dp, bezel = 20f, strength = 1.00f, dispersion = 0.038f, blurRadius = 6.0f, saturate = 1.38f, toneStrength = 0.68f)
        val Sheet   = LiquidGlassV7Config(cornerRadius = 30.dp,  bezel = 18f, strength = 0.88f, dispersion = 0.028f, blurRadius = 10.5f, saturate = 1.26f, toneStrength = 0.84f)
        val Music   = LiquidGlassV7Config(cornerRadius = 999.dp, bezel = 18f, strength = 1.00f, dispersion = 0.042f, blurRadius = 4.5f, saturate = 1.48f, toneStrength = 0.56f)
        val Lens    = LiquidGlassV7Config(cornerRadius = 999.dp, bezel = 24f, strength = 0.88f, dispersion = 0.036f, blurRadius = 0.25f, saturate = 1.46f, toneStrength = 0.08f)
    }
}

@Composable
fun Modifier.liquidGlassV7(
    agslSource: String,
    config: LiquidGlassV7Config = LiquidGlassV7Config.Pill,
    darkTheme: Boolean = isSystemInDarkTheme()
): Modifier {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return this

    val shader = remember(agslSource) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) RuntimeShader(agslSource) else null
    }

    return this.graphicsLayer {
        val effBlur = config.blurRadius * (0.18f + (1.55f - 0.18f) * config.clarity)
        val blur = if (effBlur > 0.15f) {
            RenderEffect.createBlurEffect(effBlur * 0.5f, effBlur * 0.5f, Shader.TileMode.CLAMP)
        } else null

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && shader != null && size.width > 1f && size.height > 1f) {
            val tint = if (darkTheme) config.monetDarkTint else config.monetLightTint
            shader.setFloatUniform("resolution", size.width, size.height)
            shader.setFloatUniform("cornerRadius", config.cornerRadius.toPx())
            shader.setFloatUniform("bezel", config.bezel)
            shader.setFloatUniform("strength", config.strength)
            shader.setFloatUniform("dispersion", config.dispersion)
            shader.setFloatUniform("saturateAmt", config.saturate)
            shader.setFloatUniform("toneStrength", config.toneStrength)
            shader.setFloatUniform("clarity", config.clarity)
            shader.setFloatUniform("isDark", if (darkTheme) 1f else 0f)
            shader.setFloatUniform("monetTint", tint.red, tint.green, tint.blue, tint.alpha)
            val glass = RenderEffect.createRuntimeShaderEffect(shader, "content")
            renderEffect = (if (blur != null) RenderEffect.createChainEffect(glass, blur) else glass).asComposeRenderEffect()
        } else if (blur != null) {
            renderEffect = blur.asComposeRenderEffect()
        }
        clip = true
    }
}
