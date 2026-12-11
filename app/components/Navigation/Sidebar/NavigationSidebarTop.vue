<template>
  <i18n-link :to="{ name: 'index' }" class="sidebar-lockup flex h-16 items-center overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sidebar-ring">
    <span class="logo-plate size-8 shrink-0">
      <ThemeTintedImage src="/LogoMark.webp" class="size-full text-(--logo-mark)" />
    </span>
    <ThemeTintedImage src="/LogoTextSmall.webp" label="Ruehrstaat Squadron" class="sidebar-wordmark h-7 shrink-0 text-(--wordmark)" />
  </i18n-link>
</template>

<style scoped>
/*
 * Expanded, mark and wordmark are centred together; collapsed, the mark alone sits in the middle of the icon rail.
 * Only the left padding changes, at the sidebar's own pace (200ms linear), so the mark travels with the panel edge
 * instead of jumping, while the wordmark slips back into the mark.
 */
.sidebar-lockup {
  --mark: 2rem;
  --gap: 0.75rem;
  /* LogoTextSmall.webp is 480×103, so this is its drawn width: the box hugs the letters and the lockup centres exactly. */
  --word-w: calc(1.75rem * 480 / 103);
  padding-left: calc((var(--sidebar-width) - var(--mark) - var(--gap) - var(--word-w)) / 2);
  transition: padding-left 200ms linear;
}
.sidebar-wordmark {
  width: var(--word-w);
  margin-left: var(--gap);
  /* Opening: shows once the panel has room for it. */
  transition:
    opacity 140ms ease-out 60ms,
    translate 200ms ease-out;
}
.group[data-collapsible="icon"] .sidebar-lockup {
  padding-left: calc((var(--sidebar-width-icon) - var(--mark)) / 2);
}
.group[data-collapsible="icon"] .sidebar-wordmark {
  opacity: 0;
  translate: -0.75rem 0;
  /* Closing: gone before the panel edge reaches it. */
  transition:
    opacity 100ms ease-in,
    translate 200ms ease-in;
}
@media (prefers-reduced-motion: reduce) {
  .sidebar-lockup,
  .sidebar-wordmark {
    transition: none;
  }
}
</style>
