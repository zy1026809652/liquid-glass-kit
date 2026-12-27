/**
 * liquid-glass-kit v7.1.0 — Zero-Dependency Vue 3 Adapter
 * Provides a custom directive (`v-liquid-glass`), plugin, and `<LiquidGlass>` component.
 */
import { h, ref, onMounted, onUpdated, onBeforeUnmount } from 'vue';
import LiquidGlassKit from '../liquid-glass-kit.esm.mjs';

export const vLiquidGlass = {
  mounted(el, binding) {
    if (typeof window === 'undefined') return;
    const opts = typeof binding.value === 'string'
      ? binding.value
      : (binding.value && typeof binding.value === 'object' ? binding.value : 'pill');
    LiquidGlassKit.mount(el, opts);
  },
  updated(el, binding) {
    if (typeof window === 'undefined') return;
    if (binding.value && typeof binding.value === 'object') {
      LiquidGlassKit.update(el, binding.value);
    } else if (typeof binding.value === 'string' && binding.value !== binding.oldValue) {
      LiquidGlassKit.mount(el, binding.value);
    }
  },
  unmounted(el) {
    if (typeof window === 'undefined') return;
    LiquidGlassKit.unmount(el);
  }
};

export const LiquidGlass = {
  name: 'LiquidGlass',
  props: {
    tag: { type: String, default: 'div' },
    preset: { type: String, default: 'pill' },
    options: { type: Object, default: () => ({}) }
  },
  setup(props, { slots, attrs }) {
    const elRef = ref(null);
    const PRESET_CLASSES = {
      pill: 'lgk-pill', clear: 'lgk-clear', prism: 'lgk-pill', regular: 'lgk-regular',
      dock: 'lgk-dock', bar: 'lgk-regular', lens: 'lgk-lens', card: 'lgk-card',
      navbar: 'lgk-navbar', tabdock: 'lgk-tabdock', tile: 'lgk-tile', music: 'lgk-music',
      notification: 'lgk-notification', sheet: 'lgk-sheet', toggle: 'lgk-toggle',
      slider: 'lgk-slider', segmented: 'lgk-segmented', search: 'lgk-search',
      popover: 'lgk-popover', fab: 'lgk-fab', loupe: 'lgk-lens'
    };
    const getPresetClass = (preset) => PRESET_CLASSES[preset] || 'lgk-pill';

    onMounted(() => {
      if (typeof window !== 'undefined' && elRef.value) {
        LiquidGlassKit.mount(elRef.value, { preset: props.preset, ...props.options });
      }
    });

    onUpdated(() => {
      if (typeof window !== 'undefined' && elRef.value) {
        LiquidGlassKit.update(elRef.value, { preset: props.preset, ...props.options });
      }
    });

    onBeforeUnmount(() => {
      if (typeof window !== 'undefined' && elRef.value) {
        LiquidGlassKit.unmount(elRef.value);
      }
    });

    return () => h(
      props.tag,
      { ...attrs, ref: elRef, class: [getPresetClass(props.preset), attrs.class] },
      slots.default ? slots.default() : undefined
    );
  }
};

export function createLiquidGlassPlugin() {
  return {
    install(app) {
      app.directive('liquid-glass', vLiquidGlass);
      app.component('LiquidGlass', LiquidGlass);
    }
  };
}

export default { vLiquidGlass, LiquidGlass, createLiquidGlassPlugin };
