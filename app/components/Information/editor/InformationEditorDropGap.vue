<template>
  <div v-if="active" ref="element" class="relative h-7" :style="{ marginLeft: `${depth * 1.25}rem` }" aria-hidden="true">
    <div :class="['absolute inset-x-0 top-1/2 flex -translate-y-1/2 items-center gap-2 transition-colors', over ? 'text-highlight' : 'text-muted-foreground/70']">
      <span :class="['size-2 shrink-0 rounded-full border-2', over ? 'border-highlight' : 'border-primary/40']" />
      <span :class="['h-0.5 flex-1', over ? 'bg-highlight' : 'border-t border-dashed border-primary/40']" />
      <span class="hud-label shrink-0 text-[0.65rem]">{{ $t("information.editor.end-of-chapter", { number }) }}</span>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { dropTargetForElements } from "@atlaskit/pragmatic-drag-and-drop/element/adapter";
import { editorDndKey, isTreeDragSource, resolveDrop, type TreeDropTarget } from "./dnd";

// The end of a chapter whose last child is a chapter: the one spot in the document no block edge reaches.
// Shows only while a block that may go there is being dragged.
const props = defineProps<{ parentId: string; index: number; depth: number; number: string }>();
const context = inject(editorDndKey)!;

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
