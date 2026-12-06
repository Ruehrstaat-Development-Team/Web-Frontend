<template>
  <i18n-link
    :to="{ name: 'index' }"
    class="flex h-16 items-center gap-3 overflow-hidden px-3 outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
  >
    <span class="logo-plate size-8 shrink-0 group-data-[collapsible=icon]:size-7">
      <ThemeTintedImage src="/LogoMark.webp" class="size-full text-(--logo-mark)" />
    </span>
    <ThemeTintedImage src="/LogoTextSmall.webp" label="Ruehrstaat Squadron" align="start" class="h-7 w-40 text-(--wordmark) group-data-[collapsible=icon]:hidden" />
  </i18n-link>
</template>
