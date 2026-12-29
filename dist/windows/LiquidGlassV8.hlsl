// liquid-glass-kit v8.0.0 | Windows Native HLSL (WinUI 3 / WPF / C++ / Qt)
// Aligned with aesthetic-tokens-v8.json: highp float, static 13-tap Kawase, IOR -0.04/+0.08, IGN dither
cbuffer LiquidGlassParams : register(b0) {
    float2 uResolution;
    float  uStrength;
    float  uDispersion;
    float  uBlurPx;
    float  uRimOpacity;
    float3 uSurfaceTint;
    float  uPad;
};
Texture2D uBackdrop : register(t0);
SamplerState uSampler : register(s0);

float sminCubic(float a, float b, float k) {
    float h = max(k - abs(a - b), 0.0) / max(k, 1e-5);
    return min(a, b) - h * h * h * k * (1.0 / 6.0);
}

float2 refractionNoFold(float2 uv, float2 nrm, float strength) {
    float s = clamp(strength, 0.0, 0.92);
    return clamp(uv - nrm * s * 0.12, float2(0.001, 0.001), float2(0.999, 0.999));
}

// 8-bit Interleaved Gradient Noise (IGN) anti-banding dither
float ignDither(float2 pos) {
    return frac(52.9829189 * frac(dot(pos, float2(0.06711056, 0.00583715)))) - 0.5;
}

float3 kawase13Tap(float2 uv, float2 px) {
    float3 c = uBackdrop.Sample(uSampler, uv).rgb * 0.14;
    c += uBackdrop.Sample(uSampler, uv + px * float2( 1.0,  0.0)).rgb * 0.08;
    c += uBackdrop.Sample(uSampler, uv + px * float2(-1.0,  0.0)).rgb * 0.08;
    c += uBackdrop.Sample(uSampler, uv + px * float2( 0.0,  1.0)).rgb * 0.08;
    c += uBackdrop.Sample(uSampler, uv + px * float2( 0.0, -1.0)).rgb * 0.08;
    c += uBackdrop.Sample(uSampler, uv + px * float2( 1.5,  1.5)).rgb * 0.07;
    c += uBackdrop.Sample(uSampler, uv + px * float2(-1.5,  1.5)).rgb * 0.07;
    c += uBackdrop.Sample(uSampler, uv + px * float2( 1.5, -1.5)).rgb * 0.07;
    c += uBackdrop.Sample(uSampler, uv + px * float2(-1.5, -1.5)).rgb * 0.07;
    c += uBackdrop.Sample(uSampler, uv + px * float2( 2.5,  0.0)).rgb * 0.065;
    c += uBackdrop.Sample(uSampler, uv + px * float2(-2.5,  0.0)).rgb * 0.065;
    c += uBackdrop.Sample(uSampler, uv + px * float2( 0.0,  2.5)).rgb * 0.065;
    c += uBackdrop.Sample(uSampler, uv + px * float2( 0.0, -2.5)).rgb * 0.065;
    return c;
}

float4 PSMain(float4 pos : SV_POSITION, float2 uv : TEXCOORD0) : SV_TARGET {
    float2 nrm = normalize(uv - 0.5 + 1e-5);
    float2 px = (uBlurPx / max(uResolution, float2(1.0, 1.0))) * 0.5;
    float2 uvR = refractionNoFold(uv, nrm, uStrength * (1.0 - 0.04 * uDispersion));
    float2 uvG = refractionNoFold(uv, nrm, uStrength);
    float2 uvB = refractionNoFold(uv, nrm, uStrength * (1.0 + 0.08 * uDispersion));
    float3 col = float3(kawase13Tap(uvR, px).r, kawase13Tap(uvG, px).g, kawase13Tap(uvB, px).b);
    col = lerp(col, uSurfaceTint, 0.24) + ignDither(pos.xy) / 255.0;
    return float4(saturate(col), 1.0);
}
