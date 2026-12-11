<template>
  <Sidebar collapsible="icon" class="overflow-hidden">
    <SidebarHeader class="gap-0 border-b border-sidebar-border">
      <NavigationSidebarTop />
    </SidebarHeader>
    <SidebarContent class="pt-3">
      <SidebarGroup>
        <SidebarGroupContent>
          <NavigationSidebarMenuItem v-for="item in items" :key="item.title" :selected-item="item" />
        </SidebarGroupContent>
      </SidebarGroup>
      <SidebarGroup class="mt-auto" v-if="desktop.inApp.value">
        <SidebarGroupContent>
          <NavigationSidebarMenuItem v-for="item in navigationItems.bottomItems" :key="item.title" :selected-item="item" :detail="appVersion" />
        </SidebarGroupContent>
      </SidebarGroup>
    </SidebarContent>
    <!-- No side padding: each row places its own icon on the rail's centre line (24px), the same as the menu icons. -->
    <SidebarFooter class="border-t border-sidebar-border px-0">
      <NavigationSidebarUser :expanded="expanded" />
      <ThemeModeSelector row :show-label="expanded" />
      <ThemeLanguageSelector row :show-label="expanded" />
    </SidebarFooter>
  </Sidebar>
</template>

<script lang="ts" setup>
import { useSidebar } from "@/components/ui/sidebar";

const navigationItems = navigationMenu();
const { isAdmin, isMember } = useAuth();
const items = computed(() => navigationItems.items.filter((item) => (!item.adminOnly || isAdmin.value) && (!item.membersOnly || isMember.value)));
// Shown only inside the desktop app (see useDesktop).
const desktop = useDesktop();
const { $ts } = useI18n();
// Release builds carry a number (1.2.0), local builds "dev".
const appVersion = computed(() => {
  const version = desktop.status.value?.version;
  return version ? $ts("layout-default.menu.connector-version", { version }) : undefined;
});
const { open, isMobile } = useSidebar();
// The mobile sheet is always full width, whatever the desktop collapse state is.
const expanded = computed(() => open.value || isMobile.value);
</script>
