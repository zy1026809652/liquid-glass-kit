export type LiquidGlassPreset = 'pill' | 'clear' | 'prism' | 'regular' | 'dock' | 'bar' | 'lens' | 'card';
export type LiquidGlassPlatform = 'auto' | 'windows-ultra' | 'windows-balanced' | 'android-tbdr';
export type LiquidGlassSpectralMode = 'cie3' | '5band' | 'naive3' | 'off';
export type LiquidGlassPrecision = 'tensor-bilinear' | 'bilinear-exact' | '15bit-cascade' | '8bit-ign' | '8bit-naive';
export type LiquidGlassQuality = 'off' | 'standard' | 'high';
export type LiquidGlassTheme = 'auto' | 'dark' | 'light';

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
  enableScrollAdapt(flag: boolean): void;
  mountScrollEdge(opts?: { top?: boolean; bottom?: boolean }): boolean | null;
  runOpticalMetrology(): unknown;
  destroyAll(): void;
  getStats(): LiquidGlassStats;
  computeProfileLUT(...args: unknown[]): unknown;
  buildOpticalMaps(...args: unknown[]): unknown;
  buildRimSpecularURL(...args: unknown[]): unknown;
}

export declare const version: string;
export declare const PRESETS: Record<LiquidGlassPreset, LiquidGlassOptions>;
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
export declare function enableScrollAdapt(flag: boolean): void;
export declare function mountScrollEdge(opts?: { top?: boolean; bottom?: boolean }): boolean | null;
export declare function runOpticalMetrology(): unknown;
export declare function destroyAll(): void;
export declare function getStats(): LiquidGlassStats;
export declare function computeProfileLUT(...args: unknown[]): unknown;
export declare function buildOpticalMaps(...args: unknown[]): unknown;
export declare function buildRimSpecularURL(...args: unknown[]): unknown;

export declare const LiquidGlassKit: LiquidGlassKitAPI;
export default LiquidGlassKit;
