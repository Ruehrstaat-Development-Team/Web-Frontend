<template>
  <SidebarMenuItem>
    <SidebarMenuButton :tooltip="item.title" :is-active="isActive" :class="detail && 'py-1.5'" as-child>
      <i18n-link :to="item.location">
        <component v-if="item.icon" :is="item.icon" />
        <span v-if="detail" class="flex min-w-0 flex-col leading-tight">
          <span class="truncate">{{ $t(item.title) }}</span>
          <span class="truncate text-xs font-normal text-sidebar-muted-foreground">{{ detail }}</span>
        </span>
        <span v-else>{{ $t(item.title) }}</span>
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
  /** A small second line under the title. */
  detail: {
    type: String,
    default: undefined,
  },
});

const route = useRoute();
const isActive = computed(() => {
  const name = route.name?.toString() ?? "";
  return name.startsWith("localized-" + props.item.urlCompare) || name.startsWith(props.item.urlCompare);
});
</script>
