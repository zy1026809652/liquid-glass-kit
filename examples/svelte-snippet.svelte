<script lang="ts">
  import 'liquid-glass-kit/css';
  import { liquidGlass } from 'liquid-glass-kit/svelte';
</script>

<div style="display: flex; gap: 16px; align-items: center;">
  <button class="lgk-pill" use:liquidGlass={'pill'}>Explore</button>
  <div class="lgk-card" use:liquidGlass={{ preset: 'card', blur: 9.5 }}>
    Adaptive Liquid Glass Card
  </div>
</div>
