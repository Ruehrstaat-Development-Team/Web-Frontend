<template>
  <i18n-link :to="{ name: to }" class="group block h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background">
    <article
      :class="['relative flex h-full flex-col gap-6 overflow-hidden bg-card p-6 transition-colors duration-200 hud-chamfer group-hover:bg-surface-bright', large && 'hud-rail hud-scanlines sm:p-8']"
    >
      <div class="flex items-start justify-between gap-4">
        <div :class="['flex shrink-0 items-center justify-center bg-primary/12 text-highlight hud-chamfer-sm', large ? 'size-16' : 'size-12']">
          <component :is="icon" :class="large ? 'size-8' : 'size-6'" aria-hidden="true" />
        </div>
        <Badge v-if="pending" variant="outline">{{ $t("onboard.pending") }}</Badge>
        <span v-else class="hud-label text-muted-foreground/70">// {{ code }}</span>
      </div>

      <div :class="['mt-auto min-w-0', large && 'max-w-xl']">
        <h3 :class="['font-headline font-bold uppercase tracking-tight transition-colors group-hover:text-highlight', large ? 'text-3xl sm:text-4xl' : 'text-xl']">
          {{ title }}
        </h3>
        <p class="mt-2 text-sm leading-relaxed text-muted-foreground" :class="large && 'sm:text-base'">{{ description }}</p>
      </div>

      <div v-if="statLabel || !pending" class="flex flex-wrap items-end justify-between gap-4">
        <HudStat v-if="statLabel" :label="statLabel" :value="stat === null || stat === undefined ? null : $tn(stat)" :size="large ? 'lg' : 'md'" tone="highlight" />
        <span class="hud-label ml-auto flex items-center gap-1.5 text-highlight">
          {{ $t("onboard.open") }}
          <LucideArrowRight class="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </span>
      </div>
    </article>
  </i18n-link>
</template>

<script lang="ts" setup>
import type { Component } from "vue";

// Home "on board" tile linking to a section of the site. `pending` marks sections without content yet.
defineProps<{
  to: string;
  icon: Component;
  title: string;
  description: string;
  code: string;
  stat?: number | null;
  statLabel?: string;
  pending?: boolean;
  large?: boolean;
}>();
</script>
