/*!
 * liquid-glass-kit.esm.mjs v7.1.0 (Universal 8-Stack Edition)
 * Zero-dependency ESM wrapper re-exporting all v7.1.0 core symbols.
 */
import LiquidGlassKit from './liquid-glass-kit.js';

export const version = LiquidGlassKit.version;
export const PRESETS = LiquidGlassKit.PRESETS;
export const MONET_PALETTES = LiquidGlassKit.MONET_PALETTES;
export const mount = LiquidGlassKit.mount;
export const unmount = LiquidGlassKit.unmount;
export const update = LiquidGlassKit.update;
export const scan = LiquidGlassKit.scan;
export const refreshAll = LiquidGlassKit.refreshAll;
export const setEnabled = LiquidGlassKit.setEnabled;
export const setQuality = LiquidGlassKit.setQuality;
export const setTheme = LiquidGlassKit.setTheme;
export const setClarity = LiquidGlassKit.setClarity;
export const setPlatformProfile = LiquidGlassKit.setPlatformProfile;
export const setSpectralMode = LiquidGlassKit.setSpectralMode;
export const setPrecision = LiquidGlassKit.setPrecision;
export const setTirCaustic = LiquidGlassKit.setTirCaustic;
export const setWideGamutSafe = LiquidGlassKit.setWideGamutSafe;
export const setLightAngle = LiquidGlassKit.setLightAngle;
export const setExcludeSelector = LiquidGlassKit.setExcludeSelector;
export const setMonetPalette = LiquidGlassKit.setMonetPalette;
export const setMonetSeed = LiquidGlassKit.setMonetSeed;
export const deriveMonetFromSeed = LiquidGlassKit.deriveMonetFromSeed;
export const sminCubic = LiquidGlassKit.sminCubic;
export const sminCubicGrad = LiquidGlassKit.sminCubicGrad;
export const srgbLuminance = LiquidGlassKit.srgbLuminance;
export const wcagContrastRatio = LiquidGlassKit.wcagContrastRatio;
export const ensureWCAGContrast = LiquidGlassKit.ensureWCAGContrast;
export const createSpring = LiquidGlassKit.createSpring;
export const mountContainer = LiquidGlassKit.mountContainer;
export const enableScrollAdapt = LiquidGlassKit.enableScrollAdapt;
export const mountScrollEdge = LiquidGlassKit.mountScrollEdge;
export const runOpticalMetrology = LiquidGlassKit.runOpticalMetrology;
export const destroyAll = LiquidGlassKit.destroyAll;
export const getStats = LiquidGlassKit.getStats;
export const computeProfileLUT = LiquidGlassKit.computeProfileLUT;
export const buildOpticalMaps = LiquidGlassKit.buildOpticalMaps;
export const buildRimSpecularURL = LiquidGlassKit.buildRimSpecularURL;
export const evalMonotonicTone = LiquidGlassKit.evalMonotonicTone;
export const buildToneTable = LiquidGlassKit.buildToneTable;
export const quantizeLargestRemainder = LiquidGlassKit.quantizeLargestRemainder;

export { LiquidGlassKit };
export default LiquidGlassKit;
