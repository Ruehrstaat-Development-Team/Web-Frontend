<template>
  <NavigationSidebarTooltip>
    <i18n-link
      :to="{ name: 'login', query: { redirect: route.fullPath } }"
      class="flex items-center px-2 py-2 outline-none transition-colors hover:bg-sidebar-muted focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sidebar-ring"
      :aria-label="$t('layout-default.menu.login')"
    >
      <NavigationSidebarUserProfile :expanded="expanded">
        <span class="shrink-0 text-xs font-semibold text-highlight">{{ $t("layout-default.menu.login") }}</span>
      </NavigationSidebarUserProfile>
    </i18n-link>
    <template #content>{{ $t("layout-default.menu.login") }}</template>
  </NavigationSidebarTooltip>
</template>

<script lang="ts" setup>
defineProps<{ expanded: boolean }>();
const route = useRoute();
</script>
