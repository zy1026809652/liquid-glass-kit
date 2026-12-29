// liquid-glass-kit v8.0.0 | Flutter Impeller Fragment Shader
// highp precision, 13-tap static Kawase, IOR -0.04/+0.08, sminCubic, refractionNoFold, 8-bit IGN
#include <flutter/runtime_effect.glsl>
precision highp float;

uniform vec2  uResolution;
uniform float uStrength;
uniform float uDispersion;
uniform float uBlurPx;
uniform vec3  uSurfaceTint;
uniform sampler2D uBackdrop;

out vec4 fragColor;

float sminCubic(float a, float b, float k) {
    float h = max(k - abs(a - b), 0.0) / max(k, 1e-5);
    return min(a, b) - h * h * h * k * (1.0 / 6.0);
}

vec2 refractionNoFold(vec2 uv, vec2 nrm, float strength) {
    float s = clamp(strength, 0.0, 0.92);
    return clamp(uv - nrm * s * 0.12, vec2(0.001), vec2(0.999));
}

float ignDither(vec2 pos) {
    return fract(52.9829189 * fract(dot(pos, vec2(0.06711056, 0.00583715)))) - 0.5;
}

vec3 kawase13Tap(vec2 uv, vec2 px) {
    vec3 c = texture(uBackdrop, uv).rgb * 0.14;
    c += texture(uBackdrop, uv + px * vec2( 1.0,  0.0)).rgb * 0.08;
    c += texture(uBackdrop, uv + px * vec2(-1.0,  0.0)).rgb * 0.08;
    c += texture(uBackdrop, uv + px * vec2( 0.0,  1.0)).rgb * 0.08;
    c += texture(uBackdrop, uv + px * vec2( 0.0, -1.0)).rgb * 0.08;
    c += texture(uBackdrop, uv + px * vec2( 1.5,  1.5)).rgb * 0.07;
    c += texture(uBackdrop, uv + px * vec2(-1.5,  1.5)).rgb * 0.07;
    c += texture(uBackdrop, uv + px * vec2( 1.5, -1.5)).rgb * 0.07;
    c += texture(uBackdrop, uv + px * vec2(-1.5, -1.5)).rgb * 0.07;
    c += texture(uBackdrop, uv + px * vec2( 2.5,  0.0)).rgb * 0.065;
    c += texture(uBackdrop, uv + px * vec2(-2.5,  0.0)).rgb * 0.065;
    c += texture(uBackdrop, uv + px * vec2( 0.0,  2.5)).rgb * 0.065;
    c += texture(uBackdrop, uv + px * vec2( 0.0, -2.5)).rgb * 0.065;
    return c;
}

void main() {
    vec2 pos = FlutterFragCoord().xy;
    vec2 uv = pos / max(uResolution, vec2(1.0));
    vec2 nrm = normalize(uv - 0.5 + 1e-5);
    vec2 px = (uBlurPx / max(uResolution, vec2(1.0))) * 0.5;
    vec2 uvR = refractionNoFold(uv, nrm, uStrength * (1.0 - 0.04 * uDispersion));
    vec2 uvG = refractionNoFold(uv, nrm, uStrength);
    vec2 uvB = refractionNoFold(uv, nrm, uStrength * (1.0 + 0.08 * uDispersion));
    vec3 col = vec3(kawase13Tap(uvR, px).r, kawase13Tap(uvG, px).g, kawase13Tap(uvB, px).b);
    col = mix(col, uSurfaceTint, 0.24) + ignDither(pos) / 255.0;
    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
