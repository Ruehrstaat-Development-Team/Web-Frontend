<template>
  <div class="grid grid-cols-1 gap-4">
    <!-- Palette: drag a new block into the tree, or click to add it at the end. -->
    <div>
      <p class="hud-label mb-2 text-muted-foreground">{{ $t("information.editor.add") }}</p>
      <div class="grid grid-cols-3 gap-1.5">
        <InformationEditorPaletteItem v-for="type in INFO_BLOCK_TYPES" :key="type" :type="type" :disabled="disabled" @add="$emit('create', type, { parentId: null, index: tree.roots.length })" />
      </div>
      <p class="mt-2 text-xs text-muted-foreground">{{ $t("information.editor.palette-hint") }}</p>
    </div>

    <nav class="bg-card py-2" :aria-label="$ts('information.editor.structure')">
      <p class="hud-label mb-1 px-3 text-muted-foreground">{{ $t("information.editor.structure") }}</p>
      <ul :class="busy && 'pointer-events-none opacity-70'">
        <template v-for="(node, index) in tree.roots" :key="node.block.id">
          <InformationEditorDropGap :parent-id="null" :index="index" :depth="0" />
          <InformationEditorTreeNode :node="node" />
        </template>
      </ul>
      <div
        ref="endZone"
        :class="[
          'mx-2 mt-1 flex min-h-14 items-center justify-center border border-dashed px-3 text-center text-xs transition-colors',
          endOver ? 'border-highlight bg-primary/10 text-highlight' : endActive ? 'border-primary/50 text-muted-foreground' : 'border-border text-muted-foreground',
        ]"
      >
        {{ $t(tree.roots.length ? "information.editor.drop-end" : "information.editor.drop-first") }}
      </div>
    </nav>
  </div>
</template>

<script lang="ts" setup>
import { dropTargetForElements, monitorForElements } from "@atlaskit/pragmatic-drag-and-drop/element/adapter";
import type { InfoMoveStep, InfoPlacement, InfoTree } from "~/utils/infoTree";
import { INFO_BLOCK_TYPES } from "./blocks";
import { editorTreeKey } from "./context";
import { isTreeDragSource, resolveDrop, type TreeDragSource, type TreeDropTarget } from "./dnd";

// The document's structure: palette, a drag-and-drop tree of the blocks, and a drop zone at the end.
const props = defineProps<{ tree: InfoTree; selectedId: string | null; busy: boolean; disabled: boolean }>();
const emit = defineEmits<{
  select: [id: string];
  create: [type: InfoBlockType, at: InfoPlacement];
  move: [id: string, to: InfoPlacement];
  step: [id: string, step: InfoMoveStep];
  remove: [id: string];
}>();

const tree = computed(() => props.tree);
const dragging = ref<TreeDragSource | null>(null);

provide(editorTreeKey, {
  tree,
  dragging,
  selectedId: toRef(props, "selectedId"),
  disabled: computed(() => props.disabled || props.busy),
  select: (id) => emit("select", id),
  step: (id, step) => emit("step", id, step),
  remove: (id) => emit("remove", id),
});

const endZone = ref<HTMLElement | null>(null);
const endOver = ref(false);
const endTarget: TreeDropTarget = { kind: "info-end" };
const endActive = computed(() => !!dragging.value && !!resolveDrop(tree.value, dragging.value, endTarget));

watchEffect((onCleanup) => {
  if (!endZone.value) return;
  onCleanup(
    dropTargetForElements({
      element: endZone.value,
      getData: () => endTarget,
      canDrop: ({ source }) => isTreeDragSource(source.data) && !!resolveDrop(tree.value, source.data, endTarget),
      onDragEnter: () => (endOver.value = true),
      onDragLeave: () => (endOver.value = false),
      onDrop: () => (endOver.value = false),
    })
  );
});

// One monitor for the whole tree turns a drop into a create or a move.
onMounted(() => {
  const stop = monitorForElements({
    canMonitor: ({ source }) => isTreeDragSource(source.data),
    onDragStart: ({ source }) => (dragging.value = source.data as TreeDragSource),
    onDrop: ({ source, location }) => {
      dragging.value = null;
      const target = location.current.dropTargets[0]?.data as TreeDropTarget | undefined;
      if (!target || !isTreeDragSource(source.data)) return;
      const placement = resolveDrop(tree.value, source.data, target);
      if (!placement) return;
      if (source.data.kind === "info-new") emit("create", source.data.type, placement);
      else emit("move", source.data.id, placement);
    },
  });
  onBeforeUnmount(stop);
});
</script>
