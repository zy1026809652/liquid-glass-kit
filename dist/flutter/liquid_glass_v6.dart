/// liquid_glass_v6.dart — Flutter 3.24+ Impeller LIVE Backdrop Shader Widget
/// Checks ui.ImageFilter.isShaderFilterSupported and falls back cleanly on Web/Skia.
import 'dart:ui' as ui;
import 'package:flutter/material.dart';

class LiquidGlassV6Config {
  final double cornerRadius;
  final double bezel;
  final double strength;
  final double dispersion;
  final double blurRadius;
  final double saturate;
  final double toneStrength;
  final double clarity;

  const LiquidGlassV6Config({
    this.cornerRadius = 24,
    this.bezel = 15,
    this.strength = 1.0,
    this.dispersion = 0.044,
    this.blurRadius = 1.8,
    this.saturate = 1.48,
    this.toneStrength = 0.36,
    this.clarity = 0.42,
  });

  static const pill = LiquidGlassV6Config(cornerRadius: 999, bezel: 15, strength: 1.0, dispersion: 0.044, blurRadius: 1.8, saturate: 1.48, toneStrength: 0.36);
  static const regular = LiquidGlassV6Config(cornerRadius: 26, bezel: 16, strength: 0.92, dispersion: 0.032, blurRadius: 8.5, saturate: 1.32, toneStrength: 0.85);
  static const dock = LiquidGlassV6Config(cornerRadius: 999, bezel: 20, strength: 1.0, dispersion: 0.038, blurRadius: 6.0, saturate: 1.38, toneStrength: 0.68);
  static const lens = LiquidGlassV6Config(cornerRadius: 999, bezel: 24, strength: 0.88, dispersion: 0.036, blurRadius: 0.25, saturate: 1.46, toneStrength: 0.08);
}

class LiquidGlassV6 extends StatelessWidget {
  final Widget child;
  final ui.FragmentProgram? program;
  final LiquidGlassV6Config config;
  final bool darkTheme;

  const LiquidGlassV6({
    super.key,
    required this.child,
    this.program,
    this.config = LiquidGlassV6Config.pill,
    this.darkTheme = true,
  });

  @override
  Widget build(BuildContext context) {
    final effBlur = config.blurRadius * (0.18 + (1.55 - 0.18) * config.clarity);
    final useShader = program != null && ui.ImageFilter.isShaderFilterSupported;

    return ClipRRect(
      borderRadius: BorderRadius.circular(config.cornerRadius),
      child: BackdropFilter(
        filter: useShader
            ? _buildShaderFilter(program!)
            : ui.ImageFilter.blur(sigmaX: effBlur * 0.5, sigmaY: effBlur * 0.5),
        child: Container(
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(config.cornerRadius),
            color: useShader
                ? Colors.transparent
                : (darkTheme ? const Color(0x33181E2C) : const Color(0x47FCFDFE)),
            border: useShader
                ? null
                : Border.all(color: darkTheme ? const Color(0x38FFFFFF) : const Color(0x380F172A), width: 0.85),
          ),
          child: child,
        ),
      ),
    );
  }

  ui.ImageFilter _buildShaderFilter(ui.FragmentProgram prog) {
    final s = prog.fragmentShader();
    // Uniform 0..1 is uSize (auto-populated by Flutter ImageFilter.shader)
    s.setFloat(2, config.cornerRadius);
    s.setFloat(3, config.bezel);
    s.setFloat(4, config.strength);
    s.setFloat(5, config.dispersion);
    s.setFloat(6, config.saturate);
    s.setFloat(7, config.toneStrength);
    s.setFloat(8, config.clarity);
    s.setFloat(9, darkTheme ? 1.0 : 0.0);
    return ui.ImageFilter.shader(s);
  }
}
