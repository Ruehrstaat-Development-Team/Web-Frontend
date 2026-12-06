<template>
  <i18n-link :to="{ name: to }" class="group block h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background">
    <article
      :class="[
        'relative flex h-full flex-col gap-5 overflow-hidden p-6 transition-colors duration-150',
        pending ? 'border border-border/80 bg-card/75 group-hover:bg-card' : 'bg-card hud-chamfer group-hover:bg-surface-bright',
        large && 'hud-rail sm:p-8',
      ]"
    >
      <div class="flex items-start justify-between gap-3">
        <div :class="['flex shrink-0 items-center justify-center bg-primary/14 text-highlight hud-chamfer-sm', large ? 'size-14' : 'size-10']">
          <component :is="icon" :class="large ? 'size-7' : 'size-5'" aria-hidden="true" />
        </div>
        <Badge v-if="pending" variant="outline">{{ $t("onboard.pending") }}</Badge>
      </div>

      <div :class="['min-w-0', large && 'max-w-lg']">
        <h3 :class="['font-headline font-bold tracking-[-0.02em] break-words transition-colors group-hover:text-highlight', large ? 'text-3xl sm:text-4xl' : 'text-lg']">
          {{ title }}
        </h3>
        <p :class="['mt-2 text-sm leading-relaxed text-muted-foreground', large && 'mt-3 sm:text-base']">{{ description }}</p>
      </div>

      <div v-if="statLabel || !pending" class="mt-auto flex flex-wrap items-end justify-between gap-4 border-t border-border/60 pt-4">
        <HudStat v-if="statLabel" :label="statLabel" :value="stat === null || stat === undefined ? null : $tn(stat)" :size="large ? 'lg' : 'md'" tone="highlight" />
        <span class="ml-auto flex items-center gap-1.5 font-headline text-xs font-semibold text-highlight">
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
