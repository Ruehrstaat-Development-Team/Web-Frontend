<template>
  <HudPanel chamfer rail content-class="flex flex-col items-start gap-6 py-10 sm:flex-row sm:items-center sm:gap-8 sm:px-10">
    <div class="flex size-16 shrink-0 items-center justify-center bg-primary/12 text-highlight hud-chamfer-sm sm:size-20">
      <component :is="icon ?? LucideConstruction" class="size-8" aria-hidden="true" />
    </div>
    <div class="min-w-0 max-w-2xl">
      <HudSectionLabel>{{ $t("placeholder.status") }}</HudSectionLabel>
      <h2 class="mt-2 font-headline text-2xl font-bold tracking-[-0.02em] sm:text-3xl">
        {{ title ?? $t("placeholder.title") }}
      </h2>
      <p class="mt-2.5 leading-relaxed text-muted-foreground">
        {{ description ?? $t("placeholder.description") }}
      </p>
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
