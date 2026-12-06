<template>
  <i18n-link
    :to="{ name: 'login', query: { redirect: route.fullPath } }"
    class="flex items-center px-3 py-2 outline-none transition-colors hover:bg-sidebar-muted focus-visible:ring-2 focus-visible:ring-sidebar-ring group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
    :aria-label="$t('layout-default.menu.login')"
  >
    <NavigationSidebarUserProfile :expanded="expanded">
      <span class="shrink-0 text-xs font-semibold text-highlight">{{ $t("layout-default.menu.login") }}</span>
    </NavigationSidebarUserProfile>
  </i18n-link>
</template>

<script lang="ts" setup>
defineProps<{ expanded: boolean }>();
const route = useRoute();
</script>
