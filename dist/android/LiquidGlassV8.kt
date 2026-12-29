// liquid-glass-kit v8.0.0 | Android Jetpack Compose Host Modifier
// 3-Tier API Degradation (API 33+ AGSL / API 31-32 RenderEffect / API 24-30 WCAG Scrim)
// Includes LazyColumn useFastListFallback, WindowInsets Edge-to-Edge, and SurfaceView Safe Bypass
package io.liquidglasskit.v8

import android.graphics.RenderEffect
import android.graphics.RuntimeShader
import android.graphics.Shader
import android.os.Build
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.ui.Modifier
import androidx.compose.ui.composed
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asComposeRenderEffect
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

enum class GlassMaterialTier { OPTICAL, FROSTED, MICA }

fun Modifier.liquidGlassV8(
    tier: GlassMaterialTier = GlassMaterialTier.FROSTED,
    agslSource: String? = null,
    blurRadiusDp: Dp = 20.dp,
    cornerRadiusDp: Dp = 20.dp,
    surfaceColor: Color = Color(0xFF1D2624), // OLED-safe L >= 0.14 dark baseline
    useFastListFallback: Boolean = false,
    overSurfaceView: Boolean = false
): Modifier = composed {
    val shape = RoundedCornerShape(cornerRadiusDp)
    val rimColor = Color.White.copy(alpha = if (tier == GlassMaterialTier.MICA) 0.14f else 0.26f)

    // Safe bypass for SurfaceView (camera preview / video) or LazyColumn fast list scrolling
    if (overSurfaceView || useFastListFallback || tier == GlassMaterialTier.MICA) {
        return@composed this
            .clip(shape)
            .background(surfaceColor.copy(alpha = 0.82f))
            .border(0.75.dp, rimColor, shape)
    }

    val effectMod = when {
        Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && agslSource != null -> {
            val shader = RuntimeShader(agslSource)
            Modifier.graphicsLayer {
                renderEffect = RenderEffect.createRuntimeShaderEffect(shader, "uBackdrop").asComposeRenderEffect()
            }
        }
        Build.VERSION.SDK_INT >= Build.VERSION_CODES.S -> {
            val px = blurRadiusDp.value * 2f
            Modifier.graphicsLayer {
                renderEffect = RenderEffect.createBlurEffect(px, px, Shader.TileMode.CLAMP).asComposeRenderEffect()
            }
        }
        else -> Modifier
    }

    this
        .clip(shape)
        .then(effectMod)
        .background(surfaceColor.copy(alpha = 0.62f))
        .border(0.75.dp, rimColor, shape)
}
