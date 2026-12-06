<template>
  <div class="border border-border bg-background/40 transition-colors focus-within:border-primary/60">
    <div v-if="editor" class="flex flex-wrap items-center gap-0.5 border-b border-border px-1.5 py-1" role="toolbar" :aria-label="$ts('information.editor.toolbar')">
      <template v-for="(group, groupIndex) in toolbar" :key="groupIndex">
        <span v-if="groupIndex" class="mx-1 h-4 w-px bg-border" aria-hidden="true" />
        <button
          v-for="tool in group"
          :key="tool.key"
          type="button"
          :title="$ts(`information.editor.tools.${tool.key}`)"
          :aria-label="$ts(`information.editor.tools.${tool.key}`)"
          :aria-pressed="tool.active?.() ?? undefined"
          :disabled="tool.disabled?.()"
          :class="[
            'flex size-7 items-center justify-center transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-35',
            tool.active?.() ? 'bg-primary/20 text-highlight' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
          ]"
          @mousedown.prevent
          @click="tool.run()"
        >
          <component :is="tool.icon" class="size-3.5" aria-hidden="true" />
        </button>
      </template>
    </div>

    <form v-if="linkOpen" class="flex flex-wrap items-center gap-2 border-b border-border px-2 py-1.5" @submit.prevent="applyLink">
      <Input ref="linkInput" v-model="linkHref" type="url" inputmode="url" placeholder="https://" class="h-8 min-w-48 flex-1" :aria-label="$ts('information.editor.link-url')" />
      <Button type="submit" size="sm" variant="secondary">{{ $t("information.editor.link-apply") }}</Button>
      <Button v-if="editor?.isActive('link')" type="button" size="sm" variant="ghost" @click="removeLink">{{ $t("information.editor.link-remove") }}</Button>
      <Button type="button" size="sm" variant="ghost" @click="linkOpen = false">{{ $t("common.cancel") }}</Button>
      <p v-if="linkError" class="w-full text-xs text-destructive">{{ linkError }}</p>
    </form>

    <EditorContent :editor="editor" class="info-editor-content px-4 py-3" />
  </div>
</template>

<script lang="ts" setup>
import type { Component } from "vue";
import {
  LucideBold,
  LucideCode,
  LucideItalic,
  LucideLink,
  LucideList,
  LucideListOrdered,
  LucideMinus,
  LucideQuote,
  LucideRedo2,
  LucideSquareCode,
  LucideStrikethrough,
  LucideTable,
  LucideTableCellsMerge,
  LucideTableColumnsSplit,
  LucideTableRowsSplit,
  LucideTrash2,
  LucideUnderline,
  LucideUndo2,
} from "@lucide/vue";
import { EditorContent, useEditor } from "@tiptap/vue-3";
import StarterKit from "@tiptap/starter-kit";
import { TableKit } from "@tiptap/extension-table";
import { Placeholder } from "@tiptap/extensions";
import { DocLink, type DocLinkOptions } from "./docLink";

// One text block: a TipTap editor limited to what the API accepts (services/info/content.go).
const props = defineProps<{ content?: TipTapDoc; docLinks: DocLinkOptions }>();
const emit = defineEmits<{ change: [content: TipTapDoc] }>();

const { $ts } = useI18n();

const ALLOWED_PROTOCOL = /^(https?:\/\/[^\s/]+|mailto:\S+)/i;

const editor = useEditor({
  content: props.content ?? { type: "doc", content: [{ type: "paragraph" }] },
  extensions: [
    StarterKit.configure({
      heading: false,
      link: {
        openOnClick: false,
        autolink: true,
        defaultProtocol: "https",
        isAllowedUri: (url) => ALLOWED_PROTOCOL.test(url),
      },
    }),
    TableKit.configure({ table: { resizable: false } }),
    Placeholder.configure({ placeholder: () => $ts("information.editor.text-placeholder") }),
    DocLink.configure(props.docLinks),
  ],
  editorProps: { attributes: { class: "rst-prose min-h-16 outline-none" } },
  onUpdate: ({ editor }) => emit("change", editor.getJSON() as TipTapDoc),
});

// --- Links ---------------------------------------------------------------------------------------
const linkOpen = ref(false);
const linkHref = ref("");
const linkError = ref<string | null>(null);
const linkInput = ref<{ $el?: HTMLInputElement } | null>(null);

function openLink() {
  linkHref.value = (editor.value?.getAttributes("link").href as string | undefined) ?? "";
  linkError.value = null;
  linkOpen.value = true;
  nextTick(() => (linkInput.value?.$el as HTMLInputElement | undefined)?.focus?.());
}

function applyLink() {
  const href = linkHref.value.trim();
  if (!ALLOWED_PROTOCOL.test(href)) {
    linkError.value = $ts("information.editor.link-invalid");
    return;
  }
  editor.value?.chain().focus().extendMarkRange("link").setLink({ href }).run();
  linkOpen.value = false;
}

function removeLink() {
  editor.value?.chain().focus().extendMarkRange("link").unsetLink().run();
  linkOpen.value = false;
}

// --- Toolbar -------------------------------------------------------------------------------------
type Tool = { key: string; icon: Component; run: () => void; active?: () => boolean; disabled?: () => boolean };
const chain = () => editor.value!.chain().focus();
const inTable = () => !!editor.value?.isActive("table");

const toolbar = computed<Tool[][]>(() => [
  [
    { key: "bold", icon: LucideBold, run: () => chain().toggleBold().run(), active: () => !!editor.value?.isActive("bold") },
    { key: "italic", icon: LucideItalic, run: () => chain().toggleItalic().run(), active: () => !!editor.value?.isActive("italic") },
    { key: "strike", icon: LucideStrikethrough, run: () => chain().toggleStrike().run(), active: () => !!editor.value?.isActive("strike") },
    { key: "underline", icon: LucideUnderline, run: () => chain().toggleUnderline().run(), active: () => !!editor.value?.isActive("underline") },
    { key: "code", icon: LucideCode, run: () => chain().toggleCode().run(), active: () => !!editor.value?.isActive("code") },
    { key: "link", icon: LucideLink, run: openLink, active: () => !!editor.value?.isActive("link") },
  ],
  [
    { key: "bullet-list", icon: LucideList, run: () => chain().toggleBulletList().run(), active: () => !!editor.value?.isActive("bulletList") },
    { key: "ordered-list", icon: LucideListOrdered, run: () => chain().toggleOrderedList().run(), active: () => !!editor.value?.isActive("orderedList") },
    { key: "quote", icon: LucideQuote, run: () => chain().toggleBlockquote().run(), active: () => !!editor.value?.isActive("blockquote") },
    { key: "code-block", icon: LucideSquareCode, run: () => chain().toggleCodeBlock().run(), active: () => !!editor.value?.isActive("codeBlock") },
    { key: "rule", icon: LucideMinus, run: () => chain().setHorizontalRule().run() },
  ],
  [
    { key: "table", icon: LucideTable, run: () => chain().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(), disabled: inTable },
    { key: "add-row", icon: LucideTableRowsSplit, run: () => chain().addRowAfter().run(), disabled: () => !inTable() },
    { key: "add-column", icon: LucideTableColumnsSplit, run: () => chain().addColumnAfter().run(), disabled: () => !inTable() },
    { key: "merge-cells", icon: LucideTableCellsMerge, run: () => chain().mergeOrSplit().run(), disabled: () => !inTable() },
    { key: "delete-table", icon: LucideTrash2, run: () => chain().deleteTable().run(), disabled: () => !inTable() },
  ],
  [
    { key: "undo", icon: LucideUndo2, run: () => chain().undo().run(), disabled: () => !editor.value?.can().undo() },
    { key: "redo", icon: LucideRedo2, run: () => chain().redo().run(), disabled: () => !editor.value?.can().redo() },
  ],
]);

defineExpose({ focus: () => editor.value?.commands.focus("end") });
</script>

<style>
.info-editor-content .tiptap p.is-editor-empty:first-child::before {
  content: attr(data-placeholder);
  float: left;
  height: 0;
  pointer-events: none;
  color: var(--muted-foreground);
}
.info-editor-content .tiptap .selectedCell {
  background: color-mix(in oklab, var(--primary) 18%, transparent);
}
.info-editor-content .tiptap table {
  table-layout: fixed;
}
</style>
