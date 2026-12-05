<template>
  <HudPanel chamfer powerbar class="hud-scanlines overflow-hidden" content-class="flex flex-col items-start gap-6 py-12 sm:flex-row sm:items-center sm:gap-10 sm:px-10">
    <div class="relative flex size-24 shrink-0 items-center justify-center bg-muted text-highlight hud-chamfer-sm">
      <component :is="icon ?? LucideConstruction" class="size-10" aria-hidden="true" />
    </div>
    <div class="min-w-0 max-w-2xl">
      <HudSectionLabel code="WIP">{{ $t("placeholder.status") }}</HudSectionLabel>
      <h2 class="mt-3 font-headline text-2xl font-bold uppercase tracking-tight sm:text-3xl">
        {{ title ?? $t("placeholder.title") }}
      </h2>
      <p class="mt-3 text-muted-foreground">
        {{ description ?? $t("placeholder.description") }}
      </p>
      <div class="mt-6 h-1 w-full max-w-sm overflow-hidden bg-muted" role="presentation">
        <div class="placeholder-sweep h-full w-1/3 hud-gradient" />
      </div>
    </div>
  </HudPanel>
</template>

<script lang="ts" setup>
import type { Component } from "vue";
import { LucideConstruction } from "@lucide/vue";

// Styled shell for sections that have no API behind them yet (gallery, information database).
defineProps<{
  title?: string;
  description?: string;
  icon?: Component;
}>();
</script>

<style scoped>
.placeholder-sweep {
  animation: sweep 2.4s ease-in-out infinite;
}

@keyframes sweep {
  0% {
    transform: translateX(-100%);
  }
  100% {
    transform: translateX(300%);
  }
}

@media (prefers-reduced-motion: reduce) {
  .placeholder-sweep {
    animation: none;
  }
}
</style>
