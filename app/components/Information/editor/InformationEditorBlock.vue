<template>
  <div
    :id="`edit-${block.id}`"
    :class="['relative scroll-mt-24 border-l-2 py-2 pr-1 pl-4 transition-colors', selected ? 'border-primary' : 'border-transparent hover:border-border']"
    :style="{ marginLeft: `${node.depth * 1.25}rem` }"
    @focusin="$emit('focus')"
  >
    <div class="mb-1.5 flex items-center gap-2 text-xs text-muted-foreground">
      <component :is="infoBlockIcon(block.type)" class="size-3.5" aria-hidden="true" />
      <span class="hud-label">{{ $t(`information.editor.types.${block.type}`) }}</span>
      <span v-if="node.number" class="hud-readout">{{ node.number }}</span>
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
          node.depth === 0 ? 'text-2xl uppercase' : node.depth === 1 ? 'text-xl' : 'text-lg',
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
</template>

<script lang="ts" setup>
import { LucideImageUp, LucideTriangleAlert, LucideUpload } from "@lucide/vue";
import type { InfoTreeNode } from "~/utils/infoTree";
import type { BlockEdit, BlockSaveState } from "~/composables/useInfoEditor";
import type { DocLinkOptions } from "./docLink";
import { infoBlockIcon } from "./blocks";

// One block on the editing side, in reading order. Edits are emitted; the page saves them.
const props = defineProps<{ node: InfoTreeNode; state: BlockSaveState; revision: number; selected: boolean; docLinks: DocLinkOptions }>();
const emit = defineEmits<{ edit: [change: BlockEdit]; upload: [file: File]; keepMine: []; loadTheirs: []; retry: []; focus: [] }>();

const mediaUrl = useMediaUrl();
const block = computed(() => props.node.block);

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
