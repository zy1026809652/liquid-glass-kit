// liquid-glass-kit v8.0.0 | Apple Metal Shader (iOS / macOS)
// float highp, 13-tap static Kawase, IOR -0.04/+0.08, sminCubic, refractionNoFold, IGN dither
#include <metal_stdlib>
using namespace metal;

struct LiquidGlassUniforms {
    float2 resolution;
    float  strength;
    float  dispersion;
    float  blurPx;
    float3 surfaceTint;
};

float sminCubic(float a, float b, float k) {
    float h = max(k - abs(a - b), 0.0f) / max(k, 1e-5f);
    return min(a, b) - h * h * h * k * (1.0f / 6.0f);
}

float2 refractionNoFold(float2 uv, float2 nrm, float strength) {
    float s = clamp(strength, 0.0f, 0.92f);
    return clamp(uv - nrm * s * 0.12f, float2(0.001f), float2(0.999f));
}

float ignDither(float2 pos) {
    return fract(52.9829189f * fract(dot(pos, float2(0.06711056f, 0.00583715f)))) - 0.5f;
}

float3 kawase13Tap(texture2d<float> tex, sampler smp, float2 uv, float2 px) {
    float3 c = tex.sample(smp, uv).rgb * 0.14f;
    c += tex.sample(smp, uv + px * float2( 1.0f,  0.0f)).rgb * 0.08f;
    c += tex.sample(smp, uv + px * float2(-1.0f,  0.0f)).rgb * 0.08f;
    c += tex.sample(smp, uv + px * float2( 0.0f,  1.0f)).rgb * 0.08f;
    c += tex.sample(smp, uv + px * float2( 0.0f, -1.0f)).rgb * 0.08f;
    c += tex.sample(smp, uv + px * float2( 1.5f,  1.5f)).rgb * 0.07f;
    c += tex.sample(smp, uv + px * float2(-1.5f,  1.5f)).rgb * 0.07f;
    c += tex.sample(smp, uv + px * float2( 1.5f, -1.5f)).rgb * 0.07f;
    c += tex.sample(smp, uv + px * float2(-1.5f, -1.5f)).rgb * 0.07f;
    c += tex.sample(smp, uv + px * float2( 2.5f,  0.0f)).rgb * 0.065f;
    c += tex.sample(smp, uv + px * float2(-2.5f,  0.0f)).rgb * 0.065f;
    c += tex.sample(smp, uv + px * float2( 0.0f,  2.5f)).rgb * 0.065f;
    c += tex.sample(smp, uv + px * float2( 0.0f, -2.5f)).rgb * 0.065f;
    return c;
}

fragment float4 liquidGlassV8Fragment(
    float4 pos [[position]],
    texture2d<float> backdrop [[texture(0)]],
    sampler smp [[sampler(0)]],
    constant LiquidGlassUniforms& u [[buffer(0)]]
) {
    float2 uv = pos.xy / max(u.resolution, float2(1.0f));
    float2 nrm = normalize(uv - 0.5f + 1e-5f);
    float2 px = (u.blurPx / max(u.resolution, float2(1.0f))) * 0.5f;
    float2 uvR = refractionNoFold(uv, nrm, u.strength * (1.0f - 0.04f * u.dispersion));
    float2 uvG = refractionNoFold(uv, nrm, u.strength);
    float2 uvB = refractionNoFold(uv, nrm, u.strength * (1.0f + 0.08f * u.dispersion));
    float3 col = float3(
        kawase13Tap(backdrop, smp, uvR, px).r,
        kawase13Tap(backdrop, smp, uvG, px).g,
        kawase13Tap(backdrop, smp, uvB, px).b
    );
    col = mix(col, u.surfaceTint, 0.24f) + ignDither(pos.xy) / 255.0f;
    return float4(clamp(col, 0.0f, 1.0f), 1.0f);
}
