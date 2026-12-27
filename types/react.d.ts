import type { ElementType, ReactNode, RefObject, HTMLAttributes } from 'react';
import type { LiquidGlassOptions, LiquidGlassPreset } from './index';

export interface LiquidGlassProps extends HTMLAttributes<HTMLElement> {
  as?: ElementType;
  preset?: LiquidGlassPreset;
  options?: LiquidGlassOptions;
  className?: string;
  children?: ReactNode;
}

export declare function useLiquidGlass<T extends Element = HTMLElement>(
  options?: LiquidGlassPreset | LiquidGlassOptions
): RefObject<T | null>;

export declare function LiquidGlass(props: LiquidGlassProps): ReactNode;
export default LiquidGlass;
