<template>
  <div class="mb-1 pb-2 border-b border-sidebar-border">
    <NavigationSidebarUserLoggedIn v-if="store.user" :user="store.user" :expanded="expanded" />
    <NavigationSidebarUserLoggedOut v-else :expanded="expanded" />
  </div>
</template>

<script lang="ts" setup>
defineProps<{ expanded: boolean }>();
const store = useUserStore();
</script>
