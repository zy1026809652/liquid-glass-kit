/// liquid_glass_v7.dart — Flutter 3.24+ Impeller LIVE Backdrop Shader Widget (v7.0.0)
/// Synced 1:1 to liquid-glass-kit v7.0.0 LAW (Theorem 8 Monotonic Tone + Monet HCT + 12 Presets).
/// Checks ui.ImageFilter.isShaderFilterSupported and falls back cleanly on Web/Skia.
import 'dart:ui' as ui;
import 'package:flutter/material.dart';

class LiquidGlassMonetPalette {
  final Color darkTint;
  final Color lightTint;
  const LiquidGlassMonetPalette(this.darkTint, this.lightTint);

  static const glacial   = LiquidGlassMonetPalette(Color(0x3D0E223A), Color(0x47DBEEFF));
  static const twilight  = LiquidGlassMonetPalette(Color(0x4222163A), Color(0x47EDE4FF));
  static const botanical = LiquidGlassMonetPalette(Color(0x420E2822), Color(0x47D8F5E8));
  static const amber     = LiquidGlassMonetPalette(Color(0x422E1E0E), Color(0x4CFFF0D6));
  static const sakura    = LiquidGlassMonetPalette(Color(0x3D301424), Color(0x47FFE4F0));
  static const obsidian  = LiquidGlassMonetPalette(Color(0x4712161E), Color(0x42F4F6FA));
}

class LiquidGlassV7Config {
  final double cornerRadius;
  final double bezel;
  final double strength;
  final double dispersion;
  final double blurRadius;
  final double saturate;
  final double toneStrength;
  final double clarity;
  final LiquidGlassMonetPalette monet;

  const LiquidGlassV7Config({
    this.cornerRadius = 24,
    this.bezel = 15,
    this.strength = 1.0,
    this.dispersion = 0.044,
    this.blurRadius = 1.8,
    this.saturate = 1.48,
    this.toneStrength = 0.36,
    this.clarity = 0.42,
    this.monet = LiquidGlassMonetPalette.obsidian,
  });

  static const pill         = LiquidGlassV7Config(cornerRadius: 999, bezel: 15, strength: 1.00, dispersion: 0.044, blurRadius: 1.8, saturate: 1.48, toneStrength: 0.36);
  static const clear        = LiquidGlassV7Config(cornerRadius: 999, bezel: 17, strength: 1.05, dispersion: 0.048, blurRadius: 0.6, saturate: 1.52, toneStrength: 0.18);
  static const regular      = LiquidGlassV7Config(cornerRadius: 26,  bezel: 16, strength: 0.92, dispersion: 0.032, blurRadius: 8.5, saturate: 1.32, toneStrength: 0.85);
  static const dock         = LiquidGlassV7Config(cornerRadius: 999, bezel: 20, strength: 1.00, dispersion: 0.038, blurRadius: 6.0, saturate: 1.38, toneStrength: 0.68);
  static const navbar       = LiquidGlassV7Config(cornerRadius: 999, bezel: 14, strength: 0.88, dispersion: 0.026, blurRadius: 7.5, saturate: 1.30, toneStrength: 0.74);
  static const sheet        = LiquidGlassV7Config(cornerRadius: 30,  bezel: 18, strength: 0.88, dispersion: 0.028, blurRadius: 10.5, saturate: 1.26, toneStrength: 0.84);
  static const tile         = LiquidGlassV7Config(cornerRadius: 24,  bezel: 16, strength: 0.96, dispersion: 0.036, blurRadius: 7.0, saturate: 1.40, toneStrength: 0.70);
  static const music        = LiquidGlassV7Config(cornerRadius: 999, bezel: 18, strength: 1.00, dispersion: 0.042, blurRadius: 4.5, saturate: 1.48, toneStrength: 0.56);
  static const notification = LiquidGlassV7Config(cornerRadius: 24,  bezel: 15, strength: 0.90, dispersion: 0.028, blurRadius: 8.0, saturate: 1.32, toneStrength: 0.78);
  static const toggle       = LiquidGlassV7Config(cornerRadius: 999, bezel: 12, strength: 0.96, dispersion: 0.040, blurRadius: 1.2, saturate: 1.46, toneStrength: 0.24);
  static const fab          = LiquidGlassV7Config(cornerRadius: 999, bezel: 18, strength: 1.02, dispersion: 0.048, blurRadius: 1.6, saturate: 1.50, toneStrength: 0.30);
  static const lens         = LiquidGlassV7Config(cornerRadius: 999, bezel: 24, strength: 0.88, dispersion: 0.036, blurRadius: 0.25, saturate: 1.46, toneStrength: 0.08);
}

class LiquidGlassV7 extends StatelessWidget {
  final Widget child;
  final ui.FragmentProgram? program;
  final LiquidGlassV7Config config;
  final bool darkTheme;

  const LiquidGlassV7({
    super.key,
    required this.child,
    this.program,
    this.config = LiquidGlassV7Config.pill,
    this.darkTheme = true,
  });

  @override
  Widget build(BuildContext context) {
    final effBlur = config.blurRadius * (0.18 + (1.55 - 0.18) * config.clarity);
    final useShader = program != null && ui.ImageFilter.isShaderFilterSupported;

    return LayoutBuilder(
      builder: (context, constraints) {
        final w = constraints.hasBoundedWidth ? constraints.maxWidth : 240.0;
        final h = constraints.hasBoundedHeight ? constraints.maxHeight : 64.0;
        final blurFilter = ui.ImageFilter.blur(sigmaX: effBlur * 0.5, sigmaY: effBlur * 0.5);
        final filter = useShader
            ? ui.ImageFilter.compose(outer: _buildShaderFilter(program!, w, h), inner: blurFilter)
            : blurFilter;

        return ClipRRect(
          borderRadius: BorderRadius.circular(config.cornerRadius),
          child: BackdropFilter(
            filter: filter,
            child: child,
          ),
        );
      },
    );
  }

  ui.ImageFilter _buildShaderFilter(ui.FragmentProgram prog, double w, double h) {
    final shader = prog.fragmentShader();
    final tint = darkTheme ? config.monet.darkTint : config.monet.lightTint;
    shader.setFloat(0, w);
    shader.setFloat(1, h);
    shader.setFloat(2, config.cornerRadius);
    shader.setFloat(3, config.bezel);
    shader.setFloat(4, config.strength);
    shader.setFloat(5, config.dispersion);
    shader.setFloat(6, config.blurRadius);
    shader.setFloat(7, config.saturate);
    shader.setFloat(8, config.toneStrength);
    shader.setFloat(9, config.clarity);
    shader.setFloat(10, darkTheme ? 1.0 : 0.0);
    shader.setFloat(11, tint.r);
    shader.setFloat(12, tint.g);
    shader.setFloat(13, tint.b);
    shader.setFloat(14, tint.a);
    return ui.ImageFilter.shader(shader);
  }
}
