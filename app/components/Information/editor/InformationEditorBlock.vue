<template>
  <div
    :id="`edit-${block.id}`"
    ref="root"
    :class="['relative scroll-mt-24 border-l-2 py-2 pr-1 pl-4 transition-[border-color,opacity]', selected ? 'border-primary' : 'border-transparent hover:border-border', dragged && 'opacity-40']"
    :style="{ marginLeft: `${node.depth * 1.25}rem` }"
    @focusin="$emit('focus')"
    @click="$emit('focus')"
  >
    <!-- Where the dragged block will land: before this block, after it, or (under a chapter heading) inside it. -->
    <div
      v-if="dropEdge"
      :class="['pointer-events-none absolute right-0 z-10 flex h-2 items-center', dropEdge === 'top' ? '-top-2.5' : '-bottom-2.5']"
      :style="{ left: `calc(${dropIndent}rem - 2px)` }"
      aria-hidden="true"
    >
      <span class="-ml-1 size-2 shrink-0 rounded-full border-2 border-highlight bg-background" />
      <span class="h-0.5 flex-1 bg-highlight" />
    </div>

    <div class="mb-1.5 flex items-center gap-2 text-xs text-muted-foreground">
      <div
        ref="handle"
        :class="[
          '-my-0.5 -ml-1.5 flex min-w-0 items-center gap-2 px-1.5 py-0.5 transition-colors',
          !context.disabled.value && 'cursor-grab hover:bg-muted hover:text-foreground active:cursor-grabbing',
        ]"
        :title="$ts('information.editor.drag')"
      >
        <LucideGripVertical class="size-3.5 shrink-0 opacity-60 pointer-coarse:hidden" aria-hidden="true" />
        <component :is="infoBlockIcon(block.type)" class="size-3.5 shrink-0" aria-hidden="true" />
        <span class="hud-label">{{ $t(`information.editor.types.${block.type}`) }}</span>
        <span v-if="node.number" class="hud-readout">{{ node.number }}</span>
      </div>
      <span class="ml-auto flex items-center gap-1" role="status">
        <template v-if="state === 'saving'"><LucideLoaderCircle class="size-3 animate-spin" aria-hidden="true" />{{ $t("information.editor.state.saving") }}</template>
        <template v-else-if="state === 'unsaved'"><span class="size-1.5 bg-warning" aria-hidden="true" />{{ $t("information.editor.state.unsaved") }}</template>
        <template v-else-if="state === 'error'">
          <LucideTriangleAlert class="size-3 text-destructive" aria-hidden="true" />
          <span class="text-destructive">{{ $t("information.editor.state.error") }}</span>
          <Button variant="tertiary" size="sm" class="h-auto px-1 py-0 text-xs" @click="$emit('retry')">{{ $t("information.editor.retry") }}</Button>
        </template>
      </span>
    </div>

    <!-- While dragging, the body ignores the pointer: the block takes the drop, not the text editor or inputs inside. -->
    <div :class="context.dragging.value && 'pointer-events-none'">
      <HudAlert v-if="state === 'conflict'" variant="warning" :title="$ts('information.editor.conflict-title')" class="mb-3">
        <p>{{ $t("information.editor.conflict") }}</p>
        <div class="mt-2 flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" @click="$emit('keepMine')">{{ $t("information.editor.keep-mine") }}</Button>
          <Button size="sm" variant="ghost" @click="$emit('loadTheirs')">{{ $t("information.editor.load-theirs") }}</Button>
        </div>
      </HudAlert>

      <!-- Chapter -->
      <div v-if="block.type === 'chapter'" class="flex items-baseline gap-3">
        <span class="hud-readout shrink-0 font-headline text-lg text-highlight">{{ node.number }}</span>
        <input
          ref="headingInput"
          :value="block.heading"
          maxlength="120"
          :placeholder="$ts('information.editor.heading-placeholder')"
          :aria-label="$ts('information.editor.heading-label', { number: node.number })"
          :class="[
            'w-full border-b border-transparent bg-transparent pb-1 font-headline font-bold tracking-tight outline-none placeholder:text-muted-foreground/60 focus:border-primary/60',
            node.depth === 0 ? 'text-2xl' : node.depth === 1 ? 'text-xl' : 'text-lg',
          ]"
          @input="$emit('edit', { heading: ($event.target as HTMLInputElement).value })"
        />
      </div>

      <!-- Text -->
      <InformationEditorText
        v-else-if="block.type === 'text'"
        ref="textEditor"
        :key="`${block.id}:${revision}`"
        :content="block.content"
        :doc-links="docLinks"
        @change="$emit('edit', { content: $event })"
      />

      <!-- Image -->
      <div v-else class="grid gap-2">
        <div
          :class="['relative grid min-h-40 place-items-center overflow-hidden border border-dashed transition-colors', fileOver ? 'border-highlight bg-primary/10' : 'border-border bg-background/40']"
          @dragover.prevent="onFileOver"
          @dragleave="fileOver = false"
          @drop.prevent="onFileDrop"
        >
          <img v-if="block.image" :src="mediaUrl(block.image.urls.thumb)" :alt="block.caption" class="max-h-96 w-full object-contain" />
          <div v-if="!block.image || fileOver" :class="['grid justify-items-center gap-2 p-6 text-center text-sm', block.image && 'absolute inset-0 place-content-center bg-background/80']">
            <LucideImageUp class="size-7 text-muted-foreground" aria-hidden="true" />
            <p class="text-muted-foreground">{{ $t("information.editor.image-drop") }}</p>
          </div>
          <div v-if="state === 'saving' && !block.caption" class="absolute inset-0 grid place-items-center bg-background/60">
            <LucideLoaderCircle class="size-6 animate-spin text-highlight" aria-hidden="true" />
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="secondary" @click="fileInput?.click()">
            <LucideUpload aria-hidden="true" />
            {{ $t(block.image ? "information.editor.image-replace" : "information.editor.image-pick") }}
          </Button>
          <span class="text-xs text-muted-foreground">{{ $t("information.editor.image-hint") }}</span>
          <input ref="fileInput" type="file" accept="image/png,image/jpeg,image/webp" class="sr-only" tabindex="-1" @change="onFilePicked" />
        </div>
        <Input
          :model-value="block.caption"
          maxlength="300"
          :placeholder="$ts('information.editor.caption-placeholder')"
          :aria-label="$ts('information.editor.caption-label')"
          @update:model-value="$emit('edit', { caption: String($event) })"
        />
      </div>
    </div>

    <!-- The block you work on carries its own tools on its rail: add a block below it, or move it. -->
    <div v-if="selected && !inserting && !context.dragging.value" class="absolute bottom-0 -left-0.5 z-10 flex translate-y-1/2 items-center gap-1.5">
      <button type="button" :class="tabClass" :disabled="context.disabled.value" @click="$emit('insertBelow')">
        <LucidePlus class="size-3.5" aria-hidden="true" />
        {{ $t("information.editor.add-below") }}
      </button>
      <DropdownMenu>
        <DropdownMenuTrigger as-child>
          <button type="button" :class="tabClass" :disabled="context.disabled.value">
            <LucideArrowUpDown class="size-3.5" aria-hidden="true" />
            {{ $t("information.editor.move") }}
          </button>
        </DropdownMenuTrigger>
        <InformationEditorBlockMenu :tree="context.tree.value" :id="block.id" align="start" @step="$emit('step', $event)" @remove="$emit('remove')" />
      </DropdownMenu>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { combine } from "@atlaskit/pragmatic-drag-and-drop/combine";
import { draggable, dropTargetForElements } from "@atlaskit/pragmatic-drag-and-drop/element/adapter";
import { LucideArrowUpDown, LucideGripVertical, LucideImageUp, LucideTriangleAlert, LucideUpload } from "@lucide/vue";
import type { InfoMoveStep, InfoTreeNode } from "~/utils/infoTree";
import type { BlockEdit, BlockSaveState } from "~/composables/useInfoEditor";
import type { DocLinkOptions } from "./docLink";
import { infoBlockIcon, infoBlockLabel } from "./blocks";
import { closestEdge, editorDndKey, isTreeDragSource, resolveDrop, setBlockDragPreview, type BlockEdge, type TreeDragSource, type TreeDropTarget } from "./dnd";

// One block on the editing side, in reading order. Edits are emitted; the page saves them.
// Drag it by its header; drop onto its top or bottom half to place a block before or after it.
const props = defineProps<{ node: InfoTreeNode; state: BlockSaveState; revision: number; selected: boolean; inserting: boolean; docLinks: DocLinkOptions }>();
const emit = defineEmits<{
  edit: [change: BlockEdit];
  upload: [file: File];
  keepMine: [];
  loadTheirs: [];
  retry: [];
  focus: [];
  insertBelow: [];
  step: [step: InfoMoveStep];
  remove: [];
}>();

const { $ts } = useI18n();
const context = inject(editorDndKey)!;
const mediaUrl = useMediaUrl();
const block = computed(() => props.node.block);

/** The tabs on the selected block's rail. Solid background: they sit over the gap to the next block. */
const tabClass =
  "inline-flex h-8 items-center gap-1.5 border border-primary/50 bg-background px-2.5 font-headline text-xs font-semibold text-highlight shadow-sm transition-colors hover:border-highlight hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50";

// --- Dragging -------------------------------------------------------------------------------------
const root = ref<HTMLElement | null>(null);
const handle = ref<HTMLElement | null>(null);
const dropEdge = ref<BlockEdge | null>(null);
const dragged = computed(() => context.dragging.value?.kind === "info-block" && context.dragging.value.id === block.value.id);
/** The bottom edge of a chapter heading nests the block one level deeper, so its line is indented too. */
const dropIndent = computed(() => (dropEdge.value === "bottom" && block.value.type === "chapter" ? 1.25 : 0));

const edgeTarget = (element: Element, clientY: number): TreeDropTarget => ({ kind: "info-edge", id: block.value.id, edge: closestEdge(element, clientY) });

watchEffect((onCleanup) => {
  const element = root.value;
  const dragHandle = handle.value;
  if (!element || !dragHandle) return;
  onCleanup(
    combine(
      draggable({
        element: dragHandle,
        canDrag: () => !context.disabled.value,
        getInitialData: (): TreeDragSource => ({ kind: "info-block", id: block.value.id, type: block.value.type }),
        onGenerateDragPreview: ({ nativeSetDragImage }) =>
          setBlockDragPreview(nativeSetDragImage, block.value.type, infoBlockLabel(block.value) || $ts(`information.editor.untitled.${block.value.type}`)),
      }),
      dropTargetForElements({
        element,
        getData: ({ element, input }) => edgeTarget(element, input.clientY),
        canDrop: ({ source, element, input }) => isTreeDragSource(source.data) && !!resolveDrop(context.tree.value, source.data, edgeTarget(element, input.clientY)),
        onDragEnter: ({ self }) => (dropEdge.value = (self.data as { edge: BlockEdge }).edge),
        onDrag: ({ self }) => (dropEdge.value = (self.data as { edge: BlockEdge }).edge),
        onDragLeave: () => (dropEdge.value = null),
        onDrop: () => (dropEdge.value = null),
      })
    )
  );
});

const headingInput = ref<HTMLInputElement | null>(null);
const textEditor = ref<{ focus: () => void } | null>(null);
const fileInput = ref<HTMLInputElement | null>(null);
const fileOver = ref(false);

function onFileOver(event: DragEvent) {
  if (event.dataTransfer?.types.includes("Files")) fileOver.value = true;
}

function onFileDrop(event: DragEvent) {
  fileOver.value = false;
  const file = event.dataTransfer?.files[0];
  if (file) emit("upload", file);
}

function onFilePicked(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (file) emit("upload", file);
  input.value = "";
}

defineExpose({
  focus() {
    if (block.value.type === "chapter") headingInput.value?.focus();
    else if (block.value.type === "text") textEditor.value?.focus();
    else fileInput.value?.focus();
  },
});
</script>
