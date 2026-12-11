<template>
  <i18n-link
    :to="{ name: 'carrier-id', params: { id: carrier.id } }"
    class="group block h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
  >
    <article class="flex h-full items-center gap-4 bg-card p-4 pr-5 transition-colors duration-200 hud-chamfer group-hover:bg-surface-bright">
      <span class="flex size-12 shrink-0 items-center justify-center bg-primary/12 text-highlight hud-chamfer-sm" aria-hidden="true">
        <CarrierGlyph :category="carrier.category" class="size-6" :stroke-width="1.75" />
      </span>
      <div class="min-w-0 flex-1">
        <p class="hud-readout text-xs tracking-[0.14em] text-highlight">{{ carrier.callsign }}</p>
        <h3 class="mt-0.5 truncate font-headline text-base leading-tight font-bold tracking-[-0.01em] transition-colors group-hover:text-highlight">{{ carrier.name }}</h3>
      </div>
      <LucideChevronRight class="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-highlight" aria-hidden="true" />
    </article>
  </i18n-link>
</template>

<script lang="ts" setup>
// Compact link to one of the user's own carriers (the quick-access row on the carrier list), sized like the commander cards.
defineProps<{ carrier: Carrier }>();
</script>
