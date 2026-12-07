<template>
  <SidebarMenu>
    <NavigationSidebarMenuItemCollapsible :item="selectedItem" v-if="selectedItem.children" />
    <NavigationSidebarMenuItemStatic :item="selectedItem" :detail="detail" v-else />
  </SidebarMenu>
</template>

<script lang="ts" setup>
defineProps({
  selectedItem: {
    type: Object as PropType<SidebarMenuItem>,
    required: true,
  },
  detail: {
    type: String,
    default: undefined,
  },
});
</script>

<style lang="scss" scoped></style>
