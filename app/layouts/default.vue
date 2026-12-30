<template>
  <SidebarProvider @update:open="openUpdated" :default-open="persistentStore.sidebarOpen">
    <NavigationSidebar />
    <main
      class="relative min-h-svh pb-16 transition-[width] duration-200 ease-linear @container/main"
      :class="{
        open: persistentStore.sidebarOpen,
        closed: !persistentStore.sidebarOpen,
      }"
    >
      <!-- Fixed without left/right: stays at the start edge of <main>, next to the sidebar. -->
      <div class="pointer-events-none fixed top-0 z-20 p-2">
        <SidebarTrigger class="pointer-events-auto border border-border/70 hud-glass" />
      </div>
      <NavigationSwipeArrow />
      <slot />
    </main>
  </SidebarProvider>
</template>

<script lang="ts" setup>
const persistentStore = usePersistentStore();
const openUpdated = function (open: boolean) {
  persistentStore.setSidebarOpen(open);
};
</script>

<style lang="scss" scoped>
@media (max-width: 768px) {
  main {
    width: 100%;
  }
}
@media (min-width: 769px) {
  main.open {
    width: calc(100% - var(--sidebar-width));
  }
  main.closed {
    width: calc(100% - var(--sidebar-width-icon));
  }
}
</style>
