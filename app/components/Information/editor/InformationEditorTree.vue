<template>
  <div class="grid grid-cols-1 gap-4">
    <!-- Palette: drag a new block into the document, or click to add it at the end. -->
    <div>
      <p class="hud-label mb-2 text-muted-foreground">{{ $t("information.editor.add") }}</p>
      <div class="grid grid-cols-3 gap-1.5">
        <InformationEditorPaletteItem v-for="type in INFO_BLOCK_TYPES" :key="type" :type="type" :disabled="disabled" @add="$emit('create', type, { parentId: null, index: tree.roots.length })" />
      </div>
      <p class="mt-2 text-xs text-muted-foreground">{{ $t("information.editor.palette-hint") }}</p>
    </div>

    <nav v-if="tree.roots.length" class="bg-card py-2" :aria-label="$ts('information.editor.structure')">
      <p class="hud-label mb-1 px-3 text-muted-foreground">{{ $t("information.editor.structure") }}</p>
      <ul :class="busy && 'pointer-events-none opacity-70'">
        <InformationEditorTreeNode v-for="node in tree.roots" :key="node.block.id" :node="node" />
      </ul>
    </nav>
  </div>
</template>

<script lang="ts" setup>
import type { InfoMoveStep, InfoPlacement, InfoTree } from "~/utils/infoTree";
import { INFO_BLOCK_TYPES } from "./blocks";
import { editorTreeKey } from "./context";

// The palette and an outline of the document to jump to a block or move it with its ⋯ menu.
// Dragging happens in the document itself (InformationEditorDocument).
const props = defineProps<{ tree: InfoTree; selectedId: string | null; busy: boolean; disabled: boolean }>();
const emit = defineEmits<{
  select: [id: string];
  create: [type: InfoBlockType, at: InfoPlacement];
  step: [id: string, step: InfoMoveStep];
  remove: [id: string];
}>();

provide(editorTreeKey, {
  tree: computed(() => props.tree),
  selectedId: toRef(props, "selectedId"),
  disabled: computed(() => props.disabled || props.busy),
  select: (id) => emit("select", id),
  step: (id, step) => emit("step", id, step),
  remove: (id) => emit("remove", id),
});
</script>
