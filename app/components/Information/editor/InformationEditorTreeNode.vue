<template>
  <li>
    <div
      :class="['group flex items-center gap-1.5 py-1 pr-1 text-sm transition-colors', selected ? 'bg-primary/15 text-highlight' : 'hover:bg-muted']"
      :style="{ paddingLeft: `${0.75 + node.depth * 0.875}rem` }"
    >
      <button type="button" class="flex min-w-0 flex-1 items-center gap-2 text-left focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none" @click="context.select(node.block.id)">
        <component :is="icon" class="size-3.5 shrink-0" :class="node.block.type === 'chapter' ? 'text-highlight' : 'text-muted-foreground'" aria-hidden="true" />
        <span v-if="node.number" class="hud-readout shrink-0 text-xs text-muted-foreground">{{ node.number }}</span>
        <span class="min-w-0 truncate" :class="!label && 'text-muted-foreground italic'">{{ label || placeholder }}</span>
      </button>
      <DropdownMenu>
        <DropdownMenuTrigger as-child>
          <button
            type="button"
            :disabled="context.disabled.value"
            class="flex size-6 shrink-0 items-center justify-center text-muted-foreground opacity-60 transition-opacity group-hover:opacity-100 hover:text-foreground focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            :aria-label="$ts('information.editor.block-menu', { block: label || placeholder })"
          >
            <LucideEllipsis class="size-4" aria-hidden="true" />
          </button>
        </DropdownMenuTrigger>
        <InformationEditorBlockMenu :tree="context.tree.value" :id="node.block.id" @step="context.step(node.block.id, $event)" @remove="context.remove(node.block.id)" />
      </DropdownMenu>
    </div>

    <ul v-if="node.children.length">
      <InformationEditorTreeNode v-for="child in node.children" :key="child.block.id" :node="child" />
    </ul>
  </li>
</template>

<script lang="ts" setup>
import type { InfoTreeNode } from "~/utils/infoTree";
import { editorTreeKey } from "./context";
import { infoBlockIcon, infoBlockLabel } from "./blocks";

// One row of the structure outline: click to jump to the block, or use its ⋯ menu.
const props = defineProps<{ node: InfoTreeNode }>();
const context = inject(editorTreeKey)!;
const { $ts } = useI18n();

const icon = computed(() => infoBlockIcon(props.node.block.type));
const selected = computed(() => context.selectedId.value === props.node.block.id);
const label = computed(() => infoBlockLabel(props.node.block));
const placeholder = computed(() => $ts(`information.editor.untitled.${props.node.block.type}`));
</script>
