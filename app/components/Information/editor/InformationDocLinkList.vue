<template>
  <div class="z-50 w-80 max-w-[90vw] border border-border bg-popover p-1 text-popover-foreground shadow-lg" role="listbox" :aria-label="$ts('information.editor.link-picker')">
    <p class="hud-label px-2 py-1.5 text-muted-foreground">{{ $t("information.editor.link-picker") }}</p>
    <button
      v-for="(item, index) in items"
      :key="item.id"
      type="button"
      role="option"
      :aria-selected="index === selected"
      :class="['flex w-full items-center gap-2 px-2 py-1.5 text-left text-sm', index === selected ? 'bg-primary/15 text-highlight' : 'hover:bg-muted']"
      @mousedown.prevent="pick(index)"
      @mouseenter="selected = index"
    >
      <component :is="infoCategoryIcon(item.category)" class="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
      <span class="min-w-0 flex-1 truncate">{{ item.title }}</span>
    </button>
    <p v-if="!items.length" class="px-2 py-2 text-sm text-muted-foreground">{{ $t(query ? "information.editor.link-none" : "information.editor.link-type") }}</p>
  </div>
</template>

<script lang="ts" setup>
import type { DocLinkOption } from "./docLink";

// The document picker that `[` opens in a text block.
const props = defineProps<{ items: DocLinkOption[]; query: string; command: (item: DocLinkOption) => void }>();

const selected = ref(0);
watch(
  () => props.items,
  () => (selected.value = 0)
);

function pick(index: number) {
  const item = props.items[index];
  if (item) props.command(item);
}

function onKeyDown(event: KeyboardEvent): boolean {
  if (!props.items.length) return false;
  if (event.key === "ArrowDown") selected.value = (selected.value + 1) % props.items.length;
  else if (event.key === "ArrowUp") selected.value = (selected.value + props.items.length - 1) % props.items.length;
  else if (event.key === "Enter" || event.key === "Tab") pick(selected.value);
  else return false;
  return true;
}

defineExpose({ onKeyDown });
</script>
