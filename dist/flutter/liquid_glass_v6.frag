// ============================================================================
// liquid_glass_v6.frag — Flutter 3.24+ Impeller LIVE Backdrop Shader (GLSL)
// Compatible with ui.ImageFilter.shader(shader) inside BackdropFilter.
// Includes IMPELLER_TARGET_OPENGLES Y-flip guard (synced to presets-v6.json).
// ============================================================================
#include <flutter/runtime_effect.glsl>

uniform vec2 uSize;              // Required #0 by Flutter ImageFilter.shader
uniform float uCornerRadius;
uniform float uBezel;
uniform float uStrength;
uniform float uDispersion;
uniform float uSaturate;
uniform float uToneStrength;
uniform float uClarity;
uniform float uDark;
uniform sampler2D uTextureInput; // Required sampler2D #0 (live backdrop)

out vec4 fragColor;

const float APPLE_SMOOTHING = 0.528665;
const float HALF_PI = 1.5707963;
const float SHADE = 0.019;
const float DARK_EDGE = 0.22;
const float RIM_CONTOUR = 0.30;
const float WHITE_SHARE = 0.75;

float luma709(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float quintic(float t) { t = clamp(t, 0.0, 1.0); return t * t * t * (t * (t * 6.0 - 15.0) + 10.0); }

vec2 cornerTransition(float s, float psi) {
  if (s < 0.001) return vec2(1.0, 0.0);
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
  float bump = u2 * v * v, dBump = 2.0 * u * v * v - 2.0 * u2 * v;
  return vec2(hermite + k1 * bump + k2 * bump * u, (dHermite + k1 * dBump + k2 * (dBump * u + bump)) * invSpan);
}

vec3 appleCornerSDF(vec2 p, vec2 halfSz, float r, float bezel) {
  vec2 sgn = vec2(p.x < 0.0 ? -1.0 : 1.0, p.y < 0.0 ? -1.0 : 1.0);
  vec2 q = abs(p) - (halfSz - vec2(r));
  float edge = max(q.x, q.y) - r;
  float s = (r >= min(halfSz.x, halfSz.y) * 0.96) ? 0.0 : APPLE_SMOOTHING;
  float span2 = dot(q, q);
  if (r > 0.001 && span2 > 1e-6 && q.y >= -s * q.x && q.x >= -s * q.y) {
    float span = sqrt(span2);
    vec2 u = q / span;
    if (s < 0.001) return vec3(max(span - r, edge), u * sgn);
    float phi = atan(q.y, q.x);
    bool useTop = phi > 0.7853982;
    vec2 tr = cornerTransition(s, useTop ? phi : HALF_PI - phi);
    float k = (useTop ? tr.y : -tr.y) / tr.x;
    float invS = inversesqrt(1.0 + k * k);
    return vec3(max((span - r * tr.x) * invS, edge), vec2(u.x + k * u.y, u.y - k * u.x) * invS * sgn);
  }
  if (max(q.x, q.y) > 0.0) return vec3(edge, (q.x > q.y ? vec2(1.0, 0.0) : vec2(0.0, 1.0)) * sgn);
  float diff = abs(q.x - q.y), sc = max(bezel * 0.35, 1.0);
  if (diff > 18.0 * sc) return vec3(edge, (q.x > q.y ? vec2(1.0, 0.0) : vec2(0.0, 1.0)) * sgn);
  float e = exp(-diff / sc), invL = inversesqrt(1.0 + e * e);
  return vec3(edge, (q.x > q.y ? vec2(1.0, e) : vec2(e, 1.0)) * (invL * sgn));
}

float simpsonRim(float d, float width) {
  float e = 0.8;
  if (d <= -e || d >= width + e) return 0.0;
  float t0 = clamp((d + e) / 1.6, 0.0, 1.0), c0 = 1.0 - t0 * t0 * (3.0 - 2.0 * t0);
  float t1 = clamp((d - width * 0.173 + e) / 1.6, 0.0, 1.0), c1 = 1.0 - t1 * t1 * (3.0 - 2.0 * t1);
  float t2 = clamp((d - width * 0.5 + e) / 1.6, 0.0, 1.0), c2 = 1.0 - t2 * t2 * (3.0 - 2.0 * t2);
  float t3 = clamp((d - width * 0.827 + e) / 1.6, 0.0, 1.0), c3 = 1.0 - t3 * t3 * (3.0 - 2.0 * t3);
  return max((7.0 * (c1 + c3) + 16.0 * c2) / 30.0 - c0, 0.0);
}

float toneCurve(float x, float dark, float weight) {
  float gamma = dark > 0.5 ? 0.80 : 1.40;
  float lift  = dark > 0.5 ? 0.117647 : 0.501961;
  float gain  = dark > 0.5 ? 0.68 : 0.55;
  float curve = dark > 0.5 ? 0.36 : 0.06;
  float L = pow(clamp(x, 0.0, 1.0), gamma);
  return mix(x, clamp(lift + L * (gain - curve * L), 0.0, 1.0), weight);
}

void main() {
  vec2 xy = FlutterFragCoord().xy;
  vec2 uv = xy / max(uSize, vec2(1.0));
  #ifdef IMPELLER_TARGET_OPENGLES
  uv.y = 1.0 - uv.y;
  #endif

  vec2 halfSz = uSize * 0.5;
  vec3 field = appleCornerSDF(xy - halfSz, halfSz, uCornerRadius, uBezel);
  float d = field.x;
  vec2 n = field.yz;
  float inside = -d;
  vec3 bgOrig = texture(uTextureInput, clamp(uv, 0.0, 1.0)).rgb;
  float cov = 1.0 - smoothstep(-0.8, 0.8, d);
  vec2 lightDir = vec2(-0.7071, -0.7071);

  if (cov <= 0.001) {
    float dk = simpsonRim(d, 0.85) * DARK_EDGE * (1.0 - 0.35 * abs(dot(n, lightDir)));
    fragColor = vec4(bgOrig * (1.0 - dk), 1.0);
    return;
  }

  float maxShift = clamp(uBezel * 1.05 * uStrength, 6.0, min(64.0, min(uSize.x, uSize.y) * 0.58));
  float mag = 0.0;
  if (inside < uBezel) {
    float t = clamp(inside / max(uBezel, 1.0), 0.0, 1.0);
    float u = 1.0 - t;
    mag = (1.0 - sqrt(max(0.0, 1.0 - u * u))) * quintic(t > 0.80 ? (1.0 - t) / 0.20 : 1.0);
  }
  vec2 dispUv = (-n * (mag * maxShift)) / max(uSize, vec2(1.0));
  #ifdef IMPELLER_TARGET_OPENGLES
  dispUv.y = -dispUv.y;
  #endif

  float dispK = uDispersion * 1.15;
  vec3 cHi = texture(uTextureInput, clamp(uv + dispUv * (1.0 + dispK), 0.0, 1.0)).rgb;
  vec3 cMd = texture(uTextureInput, clamp(uv + dispUv, 0.0, 1.0)).rgb;
  vec3 cLo = texture(uTextureInput, clamp(uv + dispUv * (1.0 - dispK), 0.0, 1.0)).rgb;
  vec3 rgb = vec3(
    cHi.r * 0.78 + cMd.r * 0.22,
    cHi.g * 0.14 + cMd.g * 0.72 + cLo.g * 0.14,
    cMd.b * 0.18 + cLo.b * 0.82
  );

  float toneW = clamp(uToneStrength * mix(0.08, 1.15, uClarity), 0.0, 1.0);
  if (toneW > 0.02) rgb = vec3(toneCurve(rgb.r, uDark, toneW), toneCurve(rgb.g, uDark, toneW), toneCurve(rgb.b, uDark, toneW));
  float satVal = clamp(uSaturate * mix(1.08, 0.94, uClarity), 0.9, 2.0);
  float lum = luma709(rgb);
  rgb = clamp(vec3(lum) + (rgb - vec3(lum)) * satVal, 0.0, 1.0);

  float facing = dot(n, lightDir);
  float lobe = (facing > 0.0 ? pow(facing, 6.0) : 0.0) + 0.45 * (facing < 0.0 ? pow(-facing, 6.0) : 0.0);
  float rimStr = mix(0.37, 0.95, smoothstep(0.15, 0.45, luma709(bgOrig)));
  rgb *= 1.0 - SHADE * max(facing, 0.0) * smoothstep(0.0, 5.0, max(inside, 0.0)) * (1.0 - smoothstep(5.0, 16.0, max(inside, 0.0)));
  float rimA = clamp(rimStr * (RIM_CONTOUR + (1.0 - RIM_CONTOUR) * lobe) * simpsonRim(inside, 1.05), 0.0, 1.0);
  rgb = mix(rgb, mix(bgOrig, vec3(1.0), WHITE_SHARE), rimA);
  rgb *= 1.0 - simpsonRim(d, 0.85) * DARK_EDGE * (1.0 - 0.35 * abs(facing));

  fragColor = vec4(mix(bgOrig, clamp(rgb, 0.0, 1.0), cov), 1.0);
}
