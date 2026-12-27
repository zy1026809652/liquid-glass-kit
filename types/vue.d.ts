import type { App, DefineComponent, Directive, Plugin } from 'vue';
import type { LiquidGlassOptions, LiquidGlassPreset } from './index';

export type LiquidGlassBinding = LiquidGlassPreset | LiquidGlassOptions;

export declare const vLiquidGlass: Directive<Element, LiquidGlassBinding>;

export declare const LiquidGlass: DefineComponent<{
  tag?: string;
  preset?: LiquidGlassPreset;
  options?: LiquidGlassOptions;
}>;

export declare function createLiquidGlassPlugin(): Plugin & { install(app: App): void };

declare const _default: {
  vLiquidGlass: typeof vLiquidGlass;
  LiquidGlass: typeof LiquidGlass;
  createLiquidGlassPlugin: typeof createLiquidGlassPlugin;
};
export default _default;
