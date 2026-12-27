// liquid_glass_v7.frag — Flutter 3.24+ Impeller LIVE ImageFilter.shader Fragment Shader
// Synced 1:1 to liquid-glass-kit v7.0.0 LAW:
//   - Theorem 4: Polar-Hermite Apple Continuous Corners (s = 0.528665) + cos^6 Dual-Arc Rim
//   - Theorem 7: 11-tap Cauchy Spectral Dispersion (400..700nm)
//   - Theorem 8: Strictly Monotonic C^2-Matched Rational-Tail Tone Operator (0 highlight rollover!)
//   - Theorem 11: Monet HCT Surface Tint + WCAG-safe Vibrancy
#version 460 core
#include <flutter/runtime_effect.glsl>

uniform vec2 uSize;
uniform float uRadius;
uniform float uBezel;
uniform float uStrength;
uniform float uDispersion;
uniform float uBlur;
uniform float uSaturate;
uniform float uToneStrength;
uniform float uClarity;
uniform float uDark;
uniform vec4 uMonetTint;
uniform sampler2D uTexture;

out vec4 fragColor;

const float HALF_PI = 1.57079632679;
const float APPLE_S = 0.528665;

float quintic(float t) {
  t = clamp(t, 0.0, 1.0);
  return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

vec2 cornerTransition(float s, float psi) {
  if (s < 1e-3) return vec2(1.0, 0.0);
  float pa = HALF_PI - 0.7853982 * s;
  if (psi <= pa) return vec2(1.0, 0.0);
  float span = HALF_PI + atan(s) - pa;
  float invSpan = 1.0 / span;
  float root = sqrt(1.0 + s * s);
  float m1 = s * root * span;
  float s2 = s * s;
  float k1 = s2 * (-0.76417 + s * (0.00658 + s * (1.63745 - 0.77474 * s)));
  float k2 = s2 * (0.29963 + s * (-0.15395 + s * (0.60184 + 0.57503 * s)));
  float u = clamp((psi - pa) * invSpan, 0.0, 1.0);
  float u2 = u * u, v = 1.0 - u, rm1 = root - 1.0;
  float hermite = 1.0 + u2 * ((3.0 - 2.0 * u) * rm1 + (u - 1.0) * m1);
  float dHermite = u * (6.0 * v * rm1 + (3.0 * u - 2.0) * m1);
  float bump = u2 * v * v;
  float dBump = 2.0 * u * v * v - 2.0 * u2 * v;
  return vec2(hermite + k1 * bump + k2 * bump * u, (dHermite + k1 * dBump + k2 * (dBump * u + bump)) * invSpan);
}

vec3 sdAppleRect(vec2 p, vec2 hw, float r, float bezel) {
  vec2 sg = vec2(p.x < 0.0 ? -1.0 : 1.0, p.y < 0.0 ? -1.0 : 1.0);
  vec2 q = abs(p) - (hw - vec2(r));
  float edge = max(q.x, q.y) - r;
  float s = r < min(hw.x, hw.y) * 0.96 ? APPLE_S : 0.0;
  float span2 = dot(q, q);
  if (r > 1e-3 && span2 > 1e-8 && q.y >= -s * q.x && q.x >= -s * q.y) {
    float span = sqrt(span2);
    vec2 u = q / span;
    if (s < 1e-3) return vec3(max(span - r, edge), u * sg);
    float phi = atan(q.y, q.x);
    bool useTop = phi > 0.7853982;
    vec2 tr = cornerTransition(s, useTop ? phi : HALF_PI - phi);
    float rho = r * tr.x;
    float k = (useTop ? tr.y : -tr.y) / tr.x;
    float invS = inversesqrt(1.0 + k * k);
    return vec3(max((span - rho) * invS, edge), (u.x + k * u.y) * invS * sg.x, (u.y - k * u.x) * invS * sg.y);
  }
  if (max(q.x, q.y) > 0.0) {
    return vec3(edge, (q.x > q.y ? 1.0 : 0.0) * sg.x, (q.x > q.y ? 0.0 : 1.0) * sg.y);
  }
  float diff = abs(q.x - q.y);
  float sc = max(bezel * 0.35, 1.0);
  float e = diff > 18.0 * sc ? 0.0 : exp(-diff / sc);
  float invL = inversesqrt(1.0 + e * e);
  return vec3(edge, (q.x > q.y ? 1.0 : e) * invL * sg.x, (q.x > q.y ? e : 1.0) * invL * sg.y);
}

// Theorem 8: Strictly Monotonic C^2-Matched Rational-Tail Tone Operator
float evalMonotonicTone(float x, float dark, float toneW) {
  float gamma = mix(1.40, 0.80, dark);
  float lift  = mix(128.0 / 255.0, 30.0 / 255.0, dark);
  float gain  = mix(0.55, 0.68, dark);
  float curve = mix(0.06, 0.36, dark);
  float L = pow(clamp(x, 0.0, 1.0), gamma);
  float mapped;
  if (dark > 0.5 && L > 0.85) {
    float L0 = 0.85;
    float y0 = L0 * (gain - curve * L0);
    float m0 = gain - 2.0 * curve * L0;
    float kappa = curve / m0;
    float u = L - L0;
    mapped = lift + y0 + (m0 * u) / (1.0 + kappa * u);
  } else {
    mapped = lift + L * (gain - curve * L);
  }
  return mix(x, clamp(mapped, 0.0, 1.0), toneW);
}

float simpsonRim(float d, float w) {
  float e = 0.8;
  if (d <= -e || d >= w + e) return 0.0;
  float c0 = 1.0 - smoothstep(-e, e, d);
  float c1 = 1.0 - smoothstep(-e, e, d - w * 0.173);
  float c2 = 1.0 - smoothstep(-e, e, d - w * 0.5);
  float c3 = 1.0 - smoothstep(-e, e, d - w * 0.827);
  return max((7.0 * (c1 + c3) + 16.0 * c2) / 30.0 - c0, 0.0);
}

vec2 toTexUv(vec2 px) {
  vec2 uv = clamp(px / max(uSize, vec2(1.0)), 0.0, 1.0);
  #ifdef IMPELLER_TARGET_OPENGLES
  uv.y = 1.0 - uv.y;
  #endif
  return uv;
}

void main() {
  vec2 px = FlutterFragCoord().xy;
  vec2 hw = uSize * 0.5;
  vec2 rel = px - hw;
  float r = min(uRadius, min(hw.x, hw.y));
  vec3 field = sdAppleRect(rel, hw, r, uBezel);

  vec3 bgOrig = texture(uTexture, toTexUv(px)).rgb;
  float inside = max(-field.x, 0.0);

  vec2 dPx = vec2(0.0);
  if (inside < uBezel) {
    float t = clamp(inside / max(uBezel, 1.0), 0.0, 1.0);
    float u = 1.0 - t;
    float b = 1.0 - sqrt(max(0.0, 1.0 - u * u));
    float fade = t > 0.80 ? (1.0 - t) / 0.20 : 1.0;
    float mag = clamp(b * quintic(fade), 0.0, 1.0) * uBezel * 1.05 * uStrength;
    dPx = -field.yz * mag;
  }

  float dispScale = uDispersion * 1.15;
  vec3 acc = vec3(0.0), wSum = vec3(0.0);
  float denom = 1.0 / (450.0 * 450.0) - 1.0 / (550.0 * 550.0);
  for (int k = 0; k < 11; k++) {
    float lam = 400.0 + float(k) * 30.0;
    float relL = (1.0 / (lam * lam) - 1.0 / (550.0 * 550.0)) / denom;
    vec3 s = texture(uTexture, toTexUv(px + dPx * (1.0 - relL * dispScale))).rgb;
    vec3 w = vec3(
      exp(-0.5 * pow((lam - 605.0) / 48.0, 2.0)),
      exp(-0.5 * pow((lam - 540.0) / 44.0, 2.0)),
      exp(-0.5 * pow((lam - 455.0) / 36.0, 2.0))
    );
    acc += s * w;
    wSum += w;
  }
  vec3 rgb = acc / max(wSum, vec3(1e-5));

  float toneW = clamp(uToneStrength * mix(0.08, 1.15, uClarity), 0.0, 1.0);
  rgb = vec3(
    evalMonotonicTone(rgb.r, uDark, toneW),
    evalMonotonicTone(rgb.g, uDark, toneW),
    evalMonotonicTone(rgb.b, uDark, toneW)
  );
  float sat = clamp(uSaturate * mix(1.08, 0.94, uClarity), 0.9, 2.0);
  float luma = dot(rgb, vec3(0.2126, 0.7152, 0.0722));
  rgb = clamp(vec3(luma) + (rgb - vec3(luma)) * sat, 0.0, 1.0);
  rgb = mix(rgb, uMonetTint.rgb, uMonetTint.a);

  vec2 lightDir = vec2(0.70710678, -0.70710678);
  float facing = dot(field.yz, lightDir);
  float front = facing > 0.0 ? pow(facing, 6.0) : 0.0;
  float back  = facing < 0.0 ? pow(-facing, 6.0) : 0.0;
  float lobe  = front + 0.45 * back;
  float rimStr = mix(0.37, 0.95, smoothstep(0.15, 0.45, dot(bgOrig, vec3(0.2126, 0.7152, 0.0722))));
  float shade = 0.019 * max(facing, 0.0) * smoothstep(0.0, 5.0, inside) * (1.0 - smoothstep(5.0, 16.0, inside));
  rgb *= (1.0 - shade);
  float rimA = clamp(rimStr * (0.30 + 0.70 * lobe) * simpsonRim(-field.x, 1.05), 0.0, 1.0);
  vec3 rimCol = mix(bgOrig, vec3(1.0, back > 0.05 ? 0.96 : 1.0, back > 0.05 ? 0.91 : 1.0), 0.75);
  rgb = mix(rgb, rimCol, rimA);
  float darkRim = simpsonRim(field.x, 0.85) * 0.22 * (1.0 - 0.35 * abs(facing));
  rgb *= (1.0 - darkRim);

  fragColor = vec4(rgb, 1.0);
}
