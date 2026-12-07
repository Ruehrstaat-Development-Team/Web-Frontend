<template>
  <!-- Empty: the whole box takes the first block. -->
  <div
    v-if="!tree.roots.length"
    ref="endZone"
    :class="['grid place-items-center gap-3 border border-dashed py-16 text-center transition-colors', endOver ? 'border-highlight bg-primary/10' : endActive ? 'border-primary/50' : 'border-border']"
  >
    <LucideLayers class="size-9 text-muted-foreground" aria-hidden="true" />
    <p class="max-w-sm text-sm text-muted-foreground">{{ $t("information.editor.empty") }}</p>
    <div class="flex flex-wrap justify-center gap-2">
      <Button v-for="type in INFO_BLOCK_TYPES" :key="type" variant="secondary" size="sm" :disabled="busy" @click="$emit('create', type, { parentId: null, index: 0 })">
        <component :is="infoBlockIcon(type)" aria-hidden="true" />
        {{ $t(`information.editor.types.${type}`) }}
      </Button>
    </div>
  </div>

  <template v-else>
    <div class="grid gap-3">
      <template v-for="row in rows" :key="row.key">
        <InformationEditorBlock
          v-if="row.kind === 'block'"
          :ref="(component) => setBlockRef(row.node.block.id, component)"
          :node="row.node"
          :state="states[row.node.block.id] ?? 'saved'"
          :revision="revisions[row.node.block.id] ?? 0"
          :selected="selectedId === row.node.block.id"
          :inserting="insertAfter === row.node.block.id"
          :doc-links="docLinks"
          @focus="$emit('focus', row.node.block.id)"
          @edit="$emit('edit', row.node.block.id, $event)"
          @upload="$emit('upload', row.node.block.id, $event)"
          @retry="$emit('retry', row.node.block.id)"
          @keep-mine="$emit('keepMine', row.node.block.id)"
          @load-theirs="$emit('loadTheirs', row.node.block.id)"
          @insert-below="insertAfter = row.node.block.id"
          @step="$emit('step', row.node.block.id, $event)"
          @remove="$emit('remove', row.node.block.id)"
        />
        <InformationEditorInsertSlot
          v-else-if="row.kind === 'slot'"
          :label="row.label"
          :allowed="(type) => !!placementBelow(row.afterId, type)"
          :disabled="busy"
          :style="{ marginLeft: `${row.depth * 1.25}rem` }"
          closable
          autofocus
          @pick="insertBelow(row.afterId, $event)"
          @close="closeSlot"
        />
        <InformationEditorDropGap v-else :parent-id="row.parentId" :index="row.index" :depth="row.depth" :number="row.number" />
      </template>
    </div>

    <!-- On a phone the palette is far up the page: adding to the end is always at hand down here. -->
    <InformationEditorInsertSlot
      v-if="!dragging"
      class="mt-8 @5xl/main:hidden"
      :label="$ts('information.editor.add-end')"
      :allowed="(type) => !!resolveDrop(tree, { kind: 'info-new', type }, endTarget)"
      :disabled="busy"
      @pick="(type) => $emit('create', type, { parentId: null, index: tree.roots.length })"
    />
    <div
      v-if="endActive"
      ref="endZone"
      :class="[
        'mt-3 flex min-h-14 items-center justify-center border border-dashed px-3 text-center text-xs transition-colors',
        endOver ? 'border-highlight bg-primary/10 text-highlight' : 'border-primary/50 text-muted-foreground',
      ]"
    >
      {{ $t("information.editor.drop-end") }}
    </div>
  </template>
</template>

<script lang="ts" setup>
import type { ComponentPublicInstance } from "vue";
import { dropTargetForElements, monitorForElements } from "@atlaskit/pragmatic-drag-and-drop/element/adapter";
import { LucideLayers } from "@lucide/vue";
import type { InfoMoveStep, InfoPlacement, InfoTree, InfoTreeNode } from "~/utils/infoTree";
import type { BlockEdit, BlockSaveState } from "~/composables/useInfoEditor";
import type { DocLinkOptions } from "./docLink";
import { INFO_BLOCK_TYPES, infoBlockIcon } from "./blocks";
import { editorDndKey, isTreeDragSource, resolveDrop, type TreeDragSource, type TreeDropTarget } from "./dnd";

// The document being edited, in reading order. All drag and drop happens here: palette items and blocks are
// dropped onto a block's top or bottom half, onto the end of a chapter, or onto the end of the document.
const props = defineProps<{
  tree: InfoTree;
  states: Record<string, BlockSaveState>;
  revisions: Record<string, number>;
  selectedId: string | null;
  docLinks: DocLinkOptions;
  busy: boolean;
}>();
const emit = defineEmits<{
  focus: [id: string];
  edit: [id: string, change: BlockEdit];
  upload: [id: string, file: File];
  retry: [id: string];
  keepMine: [id: string];
  loadTheirs: [id: string];
  create: [type: InfoBlockType, at: InfoPlacement];
  move: [id: string, to: InfoPlacement];
  step: [id: string, step: InfoMoveStep];
  remove: [id: string];
}>();

const { $ts } = useI18n();
const tree = computed(() => props.tree);
const dragging = ref<TreeDragSource | null>(null);
provide(editorDndKey, { tree, dragging, disabled: computed(() => props.busy) });

type Row =
  | { kind: "block"; key: string; node: InfoTreeNode }
  | { kind: "slot"; key: string; afterId: string; depth: number; label: string }
  | { kind: "gap"; key: string; parentId: string; index: number; depth: number; number: string };

/**
 * The blocks top to bottom, plus a gap after each chapter whose last child is a chapter: below that child's
 * last block, its bottom edge means "inside the inner chapter", so the outer chapter's end needs its own target.
 */
const rows = computed(() => {
  const out: Row[] = [];
  const walk = (nodes: InfoTreeNode[]) => {
    for (const node of nodes) {
      out.push({ kind: "block", key: node.block.id, node });
      if (insertAfter.value === node.block.id) out.push(slotRow(node));
      if (!node.children.length) continue;
      walk(node.children);
      if (node.children.at(-1)!.block.type === "chapter") {
        out.push({ kind: "gap", key: `end-${node.block.id}`, parentId: node.block.id, index: node.children.length, depth: node.depth + 1, number: node.number });
      }
    }
  };
  walk(props.tree.roots);
  return out;
});

// --- Adding a block below the one you work on -----------------------------------------------------
/** The block whose "Add below" slot is open. */
const insertAfter = ref<string | null>(null);
const closeSlot = () => (insertAfter.value = null);

/** "Below" means what a drop on the block's bottom edge means: after it, or first inside a chapter heading. */
function placementBelow(id: string, type: InfoBlockType): InfoPlacement | null {
  return resolveDrop(tree.value, { kind: "info-new", type }, { kind: "info-edge", id, edge: "bottom" });
}

/** The slot sits right after the block, indented to the level the new block will have, and says which level. */
function slotRow(node: InfoTreeNode): Row {
  const parentId = placementBelow(node.block.id, "text")?.parentId ?? null;
  const parent = parentId ? tree.value.byId.get(parentId) : undefined;
  return {
    kind: "slot",
    key: `slot-${node.block.id}`,
    afterId: node.block.id,
    depth: parent ? parent.depth + 1 : 0,
    label: parent ? $ts("information.editor.insert-in-chapter", { number: parent.number }) : $ts("information.editor.insert-top-level"),
  };
}

function insertBelow(id: string, type: InfoBlockType) {
  const at = placementBelow(id, type);
  closeSlot();
  if (at) emit("create", type, at);
}

// Selecting another block, starting a drag or losing the block closes the slot.
watch(
  () => [props.selectedId, !!dragging.value, !!insertAfter.value && tree.value.byId.has(insertAfter.value)] as const,
  ([selectedId, isDragging, exists]) => {
    if (insertAfter.value && (selectedId !== insertAfter.value || isDragging || !exists)) closeSlot();
  }
);

// --- Focus (the page moves the caret into a new block) -------------------------------------------
const blockRefs = new Map<string, { focus: () => void }>();
function setBlockRef(id: string, component: Element | ComponentPublicInstance | null) {
  if (component) blockRefs.set(id, component as unknown as { focus: () => void });
  else blockRefs.delete(id);
}

defineExpose({ focus: (id: string) => blockRefs.get(id)?.focus() });

// --- The end of the document ----------------------------------------------------------------------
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

// One monitor for the whole document turns a drop into a create or a move.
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
