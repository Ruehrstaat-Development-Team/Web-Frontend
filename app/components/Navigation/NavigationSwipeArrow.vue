<template>
  <!-- Fixed without `left` for back: it stays at the start edge of its parent, next to the sidebar, and slides out from under it. -->
  <div
    v-if="phase !== 'idle'"
    :class="['swipe-arrow pointer-events-none fixed z-[9] h-16 w-18', direction === 'forward' && 'swipe-arrow-forward right-0']"
    :data-phase="phase"
    :data-armed="armed"
    :style="{ '--pull': Math.min(progress, 1), '--over': Math.min(Math.max(progress - 1, 0), 1), top: touchY === null ? '50%' : `clamp(2.5rem, ${touchY}px, calc(100% - 2.5rem))` }"
    aria-hidden="true"
  >
    <div class="swipe-arrow-tab h-full bg-primary">
      <div class="swipe-arrow-tab swipe-arrow-plate relative h-full overflow-hidden bg-sidebar-background">
        <div class="swipe-arrow-fill absolute inset-0 bg-primary" />
        <svg viewBox="0 0 32 24" class="absolute top-1/2 left-[calc(50%+0.375rem)] h-7 w-9 -translate-1/2">
          <!-- The chevrons of the rank insignia: the second joins when letting go is enough. -->
          <path class="swipe-arrow-chevron" d="M14 0h7L11 12l10 12h-7L4 12z" />
          <path class="swipe-arrow-chevron swipe-arrow-second" d="M24 4h5l-6.7 8L29 20h-5l-6.7-8z" />
        </svg>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
// The arrow for swiping back or forward. Rendered by each layout, which also turns the gesture on there.
const { phase, direction, progress, armed, touchY } = useSwipeNavigation();
</script>

<style scoped>
.swipe-arrow {
  /* -100%: behind the sidebar. Slows down towards its place, and gives a little when pulled further. */
  --hidden: -100%;
  --give: 0.75rem;
  translate: calc(var(--hidden) * (1 - var(--pull)) * (1 - var(--pull)) + var(--give) * var(--over)) -50%;
}
.swipe-arrow-forward {
  --hidden: 100%;
  --give: -0.75rem;
}
/* Longer than it shows, so no gap opens at the sidebar when it gives. */
.swipe-arrow > * {
  margin-left: -0.75rem;
}
.swipe-arrow-forward > * {
  margin-right: -0.75rem;
  margin-left: 0;
  scale: -1 1;
}
.swipe-arrow-tab {
  clip-path: polygon(0 0, calc(100% - 14px) 0, 100% 14px, 100% calc(100% - 14px), calc(100% - 14px) 100%, 0 100%);
}
.swipe-arrow-plate {
  margin-right: 2px;
}
.swipe-arrow-fill {
  opacity: 0;
  transition: opacity 120ms ease-out;
}
.swipe-arrow-chevron {
  fill: var(--sidebar-primary);
  transition:
    fill 120ms ease-out,
    opacity 120ms ease-out,
    translate 160ms ease-out;
}
.swipe-arrow-second {
  opacity: 0;
  translate: 5px 0;
}
.swipe-arrow[data-armed="true"] .swipe-arrow-fill {
  opacity: 1;
}
.swipe-arrow[data-armed="true"] .swipe-arrow-chevron {
  fill: var(--primary-foreground);
  opacity: 1;
  translate: 0 0;
}
/* Letting go: back under the sidebar, after a short hold when the page changes (260ms in all, see LEAVE_MS). */
.swipe-arrow[data-phase="cancel"],
.swipe-arrow[data-phase="go"] {
  translate: var(--hidden) -50%;
  transition: translate 200ms cubic-bezier(0.4, 0, 1, 1);
}
.swipe-arrow[data-phase="go"] {
  transition-duration: 180ms;
  transition-delay: 80ms;
}
.swipe-arrow[data-phase="go"] .swipe-arrow-chevron {
  translate: -4px 0;
}
@media (prefers-reduced-motion: reduce) {
  .swipe-arrow,
  .swipe-arrow[data-phase="cancel"],
  .swipe-arrow[data-phase="go"] {
    opacity: var(--pull);
    translate: 0 -50%;
    transition: opacity 200ms linear;
  }
  .swipe-arrow[data-phase="cancel"],
  .swipe-arrow[data-phase="go"] {
    opacity: 0;
  }
}
</style>
