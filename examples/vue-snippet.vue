<script setup lang="ts">
import 'liquid-glass-kit/css';
import { LiquidGlass, vLiquidGlass } from 'liquid-glass-kit/vue';
</script>

<template>
  <div style="display: flex; gap: 16px; align-items: center;">
    <!-- Component usage -->
    <LiquidGlass tag="button" preset="pill">Explore</LiquidGlass>

    <!-- Directive usage -->
    <nav class="lgk-dock" v-liquid-glass="'dock'" style="padding: 8px 16px; display: flex; gap: 12px;">
      <span>Home</span>
      <span>Library</span>
      <span>Search</span>
    </nav>
  </div>
</template>
