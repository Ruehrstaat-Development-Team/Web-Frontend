<template>
  <div class="grid gap-3">
    <div class="flex items-baseline justify-between gap-4">
      <p class="hud-label text-muted-foreground">{{ label }}</p>
      <p class="hud-readout text-sm text-highlight">{{ $tn(total) }} {{ unit }}</p>
    </div>
    <!-- The hud-bar with its fills -->
    <slot />
    <ul class="grid gap-1.5">
      <slot name="legend" />
    </ul>
    <slot name="notes" />
  </div>
</template>

<script lang="ts" setup>
// A measured quantity as carrier management shows it: what is measured and its whole, the bar,
// one HudMeterRow per part, then notes.
withDefaults(defineProps<{ label: string; total: number; unit?: string }>(), { unit: "t" });
</script>
