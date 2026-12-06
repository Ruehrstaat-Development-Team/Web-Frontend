<template>
  <button
    ref="element"
    type="button"
    :disabled="disabled"
    :class="[
      'flex cursor-grab flex-col items-center gap-1.5 border border-border bg-card px-2 py-2.5 text-xs font-medium transition-colors hover:border-primary/60 hover:text-highlight focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none active:cursor-grabbing disabled:pointer-events-none disabled:opacity-50',
      dragging && 'opacity-50',
    ]"
    :title="$ts('information.editor.palette-item-hint')"
    @click="$emit('add')"
  >
    <component :is="infoBlockIcon(type)" class="size-4" aria-hidden="true" />
    {{ $t(`information.editor.types.${type}`) }}
  </button>
</template>

<script lang="ts" setup>
import { draggable } from "@atlaskit/pragmatic-drag-and-drop/element/adapter";
import { infoBlockIcon } from "./blocks";
import type { TreeDragSource } from "./dnd";

// A block type to drag into the structure tree; clicking adds it at the end of the document.
const props = defineProps<{ type: InfoBlockType; disabled?: boolean }>();
defineEmits<{ add: [] }>();

const element = ref<HTMLElement | null>(null);
const dragging = ref(false);

watchEffect((onCleanup) => {
  if (!element.value) return;
  onCleanup(
    draggable({
      element: element.value,
      canDrag: () => !props.disabled,
      getInitialData: (): TreeDragSource => ({ kind: "info-new", type: props.type }),
      onDragStart: () => (dragging.value = true),
      onDrop: () => (dragging.value = false),
    })
  );
});
</script>
