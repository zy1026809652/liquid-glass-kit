export interface GPUGlassShape {
  cx: number;
  cy: number;
  hw: number;
  hh: number;
  r?: number;
  bezel?: number;
  strength?: number;
  dispersion?: number;
}

export interface GPURenderParams {
  smoothK?: number;
  clarity?: number;
  theme?: 'dark' | 'light';
  tint?: [number, number, number, number];
  lightAngle?: number;
}

export interface LiquidGlassGPUInstance {
  supported: boolean;
  gl?: WebGL2RenderingContext;
  setBackdrop(source: TexImageSource): void;
  render(shapes: GPUGlassShape[], params?: GPURenderParams): void;
  destroy(): void;
}

export declare function createLiquidGlassGPU(
  canvas: HTMLCanvasElement,
  options?: { preserveDrawingBuffer?: boolean }
): LiquidGlassGPUInstance;

export default createLiquidGlassGPU;
