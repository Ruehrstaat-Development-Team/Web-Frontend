<template>
  <div ref="element" :class="['relative transition-all', active ? 'h-4' : 'h-1.5']" aria-hidden="true">
    <div v-if="active" :class="['absolute inset-x-1 top-1/2 h-0.5 -translate-y-1/2 transition-colors', over ? 'bg-highlight' : 'bg-primary/30']" :style="{ marginLeft: `${depth * 0.875}rem` }" />
  </div>
</template>

<script lang="ts" setup>
import { dropTargetForElements } from "@atlaskit/pragmatic-drag-and-drop/element/adapter";
import { editorTreeKey } from "./context";
import { isTreeDragSource, resolveDrop, type TreeDropTarget } from "./dnd";

// A drop zone between two rows: the block lands at `index` among the children of `parentId`.
const props = defineProps<{ parentId: string | null; index: number; depth: number }>();
const context = inject(editorTreeKey)!;

const element = ref<HTMLElement | null>(null);
const over = ref(false);
const target = (): TreeDropTarget => ({ kind: "info-gap", parentId: props.parentId, index: props.index });
const active = computed(() => !!context.dragging.value && !!resolveDrop(context.tree.value, context.dragging.value, target()));

watchEffect((onCleanup) => {
  if (!element.value) return;
  onCleanup(
    dropTargetForElements({
      element: element.value,
      getData: () => target(),
      canDrop: ({ source }) => isTreeDragSource(source.data) && !!resolveDrop(context.tree.value, source.data, target()),
      onDragEnter: () => (over.value = true),
      onDragLeave: () => (over.value = false),
      onDrop: () => (over.value = false),
    })
  );
});
</script>
