// liquid-glass-kit v8.0.0 | Flutter Impeller Widget with fakeGlass fast list tier
import 'dart:ui' as ui;
import 'package:flutter/material.dart';

class LiquidGlassV8 extends StatelessWidget {
  final Widget child;
  final bool fakeGlass;
  final double blurSigma;
  final double borderRadius;
  final Color surfaceColor;

  const LiquidGlassV8({
    super.key,
    required this.child,
    this.fakeGlass = false,
    this.blurSigma = 18.0,
    this.borderRadius = 20.0,
    this.surfaceColor = const Color(0xFF1D2624),
  });

  @override
  Widget build(BuildContext context) {
    final radius = BorderRadius.circular(borderRadius);
    if (fakeGlass) {
      return ClipRRect(
        borderRadius: radius,
        child: Container(
          decoration: BoxDecoration(
            color: surfaceColor.withValues(alpha: 0.84),
            borderRadius: radius,
            border: Border.all(color: Colors.white.withValues(alpha: 0.16), width: 0.75),
          ),
          child: child,
        ),
      );
    }
    return ClipRRect(
      borderRadius: radius,
      child: BackdropFilter(
        filter: ui.ImageFilter.blur(sigmaX: blurSigma, sigmaY: blurSigma),
        child: Container(
          decoration: BoxDecoration(
            color: surfaceColor.withValues(alpha: 0.58),
            borderRadius: radius,
            border: Border.all(color: Colors.white.withValues(alpha: 0.26), width: 0.75),
          ),
          child: child,
        ),
      ),
    );
  }
}
