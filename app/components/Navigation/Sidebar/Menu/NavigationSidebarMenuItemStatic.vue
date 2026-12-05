<template>
  <SidebarMenuItem>
    <SidebarMenuButton :tooltip="$ts(item.title)" :is-active="isActive" as-child>
      <i18n-link :to="item.location">
        <component v-if="item.icon" :is="item.icon" />
        <span>{{ $t(item.title) }}</span>
      </i18n-link>
    </SidebarMenuButton>
  </SidebarMenuItem>
</template>

<script lang="ts" setup>
const props = defineProps({
  item: {
    type: Object as PropType<SidebarMenuItem>,
    required: true,
  },
});

const route = useRoute();
const isActive = computed(() => {
  const name = route.name?.toString() ?? "";
  return name.startsWith("localized-" + props.item.urlCompare) || name.startsWith(props.item.urlCompare);
});
</script>
