<template>
  <i18n-link
    :to="{ name: 'index' }"
    class="flex h-16 items-center gap-3 overflow-hidden px-3 outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
  >
    <img src="/LogoMark.webp" alt="" width="32" height="32" class="size-8 shrink-0 object-contain group-data-[collapsible=icon]:size-7" />
    <img
      src="/LogoTextSmall.webp"
      alt="Ruehrstaat Squadron"
      width="160"
      height="28"
      class="h-7 w-40 object-contain object-left brightness-0 opacity-80 dark:opacity-100 dark:brightness-100 group-data-[collapsible=icon]:hidden"
    />
  </i18n-link>
</template>
