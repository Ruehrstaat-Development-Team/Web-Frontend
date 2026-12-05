<template>
  <section
    :class="
      cn(
        'relative bg-card text-card-foreground',
        rail && 'hud-rail',
        chamfer && 'hud-chamfer',
        glass && 'hud-glass',
        props.class
      )
    "
  >
    <div v-if="powerbar" class="hud-powerbar absolute inset-x-0 top-0" aria-hidden="true" />
    <header v-if="hasHeader" class="flex items-start justify-between gap-4 px-6 pt-5 pb-4">
      <slot name="header">
        <div class="min-w-0">
          <HudSectionLabel v-if="label" class="mb-1.5">{{ label }}</HudSectionLabel>
          <h2 v-if="title" class="flex items-center gap-3 font-headline text-base font-semibold uppercase tracking-[0.14em]">
            <component :is="icon" v-if="icon" class="size-5 shrink-0 text-highlight" aria-hidden="true" />
            <span class="truncate">{{ title }}</span>
          </h2>
        </div>
      </slot>
      <div v-if="$slots.actions" class="flex shrink-0 items-center gap-2">
        <slot name="actions" />
      </div>
    </header>
    <div :class="cn(padded && 'px-6 pb-6', padded && !hasHeader && 'pt-6', contentClass)">
      <slot />
    </div>
  </section>
</template>

<script lang="ts" setup>
import type { Component, HTMLAttributes } from "vue";
import { cn } from "@/lib/utils";

// Tonal module surface. `rail` = 2px violet leading edge for high-priority panels,
// `chamfer` = cut corners, `powerbar` = thin "active power" line on top.
const props = withDefaults(
  defineProps<{
    title?: string;
    label?: string;
    icon?: Component;
    rail?: boolean;
    chamfer?: boolean;
    glass?: boolean;
    powerbar?: boolean;
    padded?: boolean;
    class?: HTMLAttributes["class"];
    contentClass?: HTMLAttributes["class"];
  }>(),
  { padded: true }
);

const slots = useSlots();
const hasHeader = computed(() => !!(props.title || props.label || slots.header || slots.actions));
</script>
