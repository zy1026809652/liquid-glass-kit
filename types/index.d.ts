export type LiquidGlassPreset =
  | 'pill' | 'clear' | 'prism' | 'regular' | 'dock' | 'bar' | 'lens' | 'card'
  | 'navbar' | 'tabdock' | 'tile' | 'music' | 'notification' | 'sheet'
  | 'toggle' | 'slider' | 'segmented' | 'search' | 'popover' | 'fab' | 'loupe';

export type LiquidGlassPlatform = 'auto' | 'windows-ultra' | 'windows-balanced' | 'windows-low-power' | 'android-tbdr';
export type LiquidGlassSpectralMode = 'cie3' | '5band' | 'naive3' | 'off';
export type LiquidGlassPrecision = 'tensor-compact' | 'tensor-bilinear' | 'bilinear-exact' | '15bit-cascade' | '8bit-ign' | '8bit-naive';
export type LiquidGlassQuality = 'off' | 'standard' | 'high';
export type LiquidGlassTheme = 'auto' | 'dark' | 'light';
export type LiquidGlassMonetName = 'glacial' | 'twilight' | 'botanical' | 'amber' | 'sakura' | 'obsidian';

export interface MonetPalette {
  name: string;
  seed: string;
  darkTint: string;
  lightTint: string;
  accent: string;
  glowDark: string;
  glowLight: string;
}

export interface WCAGContrastResult {
  theme: 'dark' | 'light';
  ink: string;
  scrimRgba: string;
  minScrimAlpha: number;
  contrastRatio: number;
  pass: boolean;
}

export interface SpringController {
  step(dt?: number): { value: number; velocity: number; settled: boolean };
  setTarget(nextTarget: number, nextVel?: number): void;
  getState(): { value: number; target: number; velocity: number };
}

export interface LiquidGlassOptions {
  preset?: LiquidGlassPreset;
  profile?: 'ios26' | 'squircle' | 'prism' | 'convex' | 'lip';
  ior?: number;
  bezel?: number;
  thickness?: number;
  strength?: number;
  depthEffect?: number;
  magnify?: number;
  dispersion?: number;
  blur?: number;
  saturate?: number;
  toneStrength?: number;
  clarity?: number;
  tirCaustic?: number;
  rimShineDark?: number;
  rimShineLight?: number;
  rimSheen?: number;
  rimWidth?: number;
  hairlineDark?: number;
  hairlineLight?: number;
  innerShadow?: number;
  mapBlur?: number;
  spectralMode?: LiquidGlassSpectralMode;
  precision?: LiquidGlassPrecision;
  platform?: LiquidGlassPlatform;
  wideGamutSafe?: boolean;
  interactive?: boolean;
  rim?: boolean;
  fallbackBlur?: number;
  theme?: LiquidGlassTheme;
}

export interface LiquidGlassStats {
  version: string;
  supported: boolean;
  enabled: boolean;
  quality: LiquidGlassQuality;
  clarity: number;
  platform: Exclude<LiquidGlassPlatform, 'auto'>;
  browserEngine: string;
  spectralMode: LiquidGlassSpectralMode;
  precision: LiquidGlassPrecision;
  tirCaustic: number | null;
  wideGamutSafe: boolean;
  squircleOK: boolean;
  mountedCount: number;
  cachedFilters: number;
  cachedRims: number;
}

export interface LiquidGlassKitAPI {
  version: string;
  PRESETS: Record<LiquidGlassPreset, LiquidGlassOptions>;
  MONET_PALETTES: Record<LiquidGlassMonetName, MonetPalette>;
  mount(el: Element, opts?: LiquidGlassPreset | LiquidGlassOptions): unknown;
  unmount(el: Element): void;
  update(el: Element, patch: LiquidGlassOptions): unknown;
  scan(scope?: ParentNode): number;
  refreshAll(force?: boolean): void;
  setEnabled(flag: boolean): void;
  setQuality(q: LiquidGlassQuality): void;
  setTheme(t: LiquidGlassTheme): void;
  setClarity(v: number): void;
  setPlatformProfile(p: LiquidGlassPlatform): void;
  setSpectralMode(m: LiquidGlassSpectralMode): void;
  setPrecision(p: LiquidGlassPrecision): void;
  setTirCaustic(v: number | null): void;
  setWideGamutSafe(flag: boolean): void;
  setLightAngle(rad: number): void;
  setExcludeSelector(selector: string): void;
  setMonetPalette(nameOrPalette: LiquidGlassMonetName | string | MonetPalette): MonetPalette;
  setMonetSeed(hex: string): MonetPalette;
  deriveMonetFromSeed(hex: string): MonetPalette;
  sminCubic(a: number, b: number, k: number): number;
  sminCubicGrad(a: { d: number; nx: number; ny: number }, b: { d: number; nx: number; ny: number }, k: number): { d: number; nx: number; ny: number; blend: number };
  srgbLuminance(rgb: [number, number, number]): number;
  wcagContrastRatio(rgb1: [number, number, number], rgb2: [number, number, number]): number;
  ensureWCAGContrast(bgRgb: [number, number, number], opts?: { large?: boolean; target?: number }): WCAGContrastResult;
  createSpring(opts?: { dampingRatio?: number; response?: number; value?: number; target?: number; velocity?: number; precision?: number; maxDt?: number }): SpringController;
  mountContainer(containerEl: Element, opts?: { spacing?: number }): { el: Element; spacing: number; mountedChildren: number; destroy(): void } | null;
  enableScrollAdapt(flag: boolean): void;
  mountScrollEdge(opts?: { top?: boolean; bottom?: boolean }): boolean | null;
  runOpticalMetrology(): unknown;
  destroyAll(): void;
  getStats(): LiquidGlassStats;
  computeProfileLUT(...args: unknown[]): unknown;
  buildOpticalMaps(...args: unknown[]): unknown;
  buildRimSpecularURL(...args: unknown[]): unknown;
  evalMonotonicTone(x: number, theme: 'dark' | 'light', toneWeight: number): number;
  buildToneTable(theme: 'dark' | 'light', toneWeight: number): string;
  quantizeLargestRemainder(weights: number[], total?: number): number[];
}

export declare const version: string;
export declare const PRESETS: Record<LiquidGlassPreset, LiquidGlassOptions>;
export declare const MONET_PALETTES: Record<LiquidGlassMonetName, MonetPalette>;
export declare function mount(el: Element, opts?: LiquidGlassPreset | LiquidGlassOptions): unknown;
export declare function unmount(el: Element): void;
export declare function update(el: Element, patch: LiquidGlassOptions): unknown;
export declare function scan(scope?: ParentNode): number;
export declare function refreshAll(force?: boolean): void;
export declare function setEnabled(flag: boolean): void;
export declare function setQuality(q: LiquidGlassQuality): void;
export declare function setTheme(t: LiquidGlassTheme): void;
export declare function setClarity(v: number): void;
export declare function setPlatformProfile(p: LiquidGlassPlatform): void;
export declare function setSpectralMode(m: LiquidGlassSpectralMode): void;
export declare function setPrecision(p: LiquidGlassPrecision): void;
export declare function setTirCaustic(v: number | null): void;
export declare function setWideGamutSafe(flag: boolean): void;
export declare function setLightAngle(rad: number): void;
export declare function setExcludeSelector(selector: string): void;
export declare function setMonetPalette(nameOrPalette: LiquidGlassMonetName | string | MonetPalette): MonetPalette;
export declare function setMonetSeed(hex: string): MonetPalette;
export declare function deriveMonetFromSeed(hex: string): MonetPalette;
export declare function sminCubic(a: number, b: number, k: number): number;
export declare function sminCubicGrad(a: { d: number; nx: number; ny: number }, b: { d: number; nx: number; ny: number }, k: number): { d: number; nx: number; ny: number; blend: number };
export declare function srgbLuminance(rgb: [number, number, number]): number;
export declare function wcagContrastRatio(rgb1: [number, number, number], rgb2: [number, number, number]): number;
export declare function ensureWCAGContrast(bgRgb: [number, number, number], opts?: { large?: boolean; target?: number }): WCAGContrastResult;
export declare function createSpring(opts?: { dampingRatio?: number; response?: number; value?: number; target?: number; velocity?: number; precision?: number; maxDt?: number }): SpringController;
export declare function mountContainer(containerEl: Element, opts?: { spacing?: number }): { el: Element; spacing: number; mountedChildren: number; destroy(): void } | null;
export declare function enableScrollAdapt(flag: boolean): void;
export declare function mountScrollEdge(opts?: { top?: boolean; bottom?: boolean }): boolean | null;
export declare function runOpticalMetrology(): unknown;
export declare function destroyAll(): void;
export declare function getStats(): LiquidGlassStats;
export declare function computeProfileLUT(...args: unknown[]): unknown;
export declare function buildOpticalMaps(...args: unknown[]): unknown;
export declare function buildRimSpecularURL(...args: unknown[]): unknown;
export declare function evalMonotonicTone(x: number, theme: 'dark' | 'light', toneWeight: number): number;
export declare function buildToneTable(theme: 'dark' | 'light', toneWeight: number): string;
export declare function quantizeLargestRemainder(weights: number[], total?: number): number[];

export declare const LiquidGlassKit: LiquidGlassKitAPI;
export default LiquidGlassKit;
