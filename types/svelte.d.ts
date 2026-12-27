import type { LiquidGlassOptions, LiquidGlassPreset } from './index';

export type LiquidGlassParam = LiquidGlassPreset | LiquidGlassOptions;

export interface LiquidGlassActionReturn {
  update(nextOpts?: LiquidGlassParam): void;
  destroy(): void;
}

export declare function liquidGlass(node: Element, options?: LiquidGlassParam): LiquidGlassActionReturn;
export default liquidGlass;
