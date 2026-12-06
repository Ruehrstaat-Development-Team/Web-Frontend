<template>
  <li>
    <div
      ref="row"
      :class="[
        'group flex items-center gap-1.5 py-1 pr-1 text-sm transition-colors',
        selected ? 'bg-primary/15 text-highlight' : 'hover:bg-muted',
        dragged && 'opacity-40',
        dropOver && 'ring-2 ring-highlight ring-inset',
        dropBlocked && 'opacity-50',
      ]"
      :style="{ paddingLeft: `${0.25 + node.depth * 0.875}rem` }"
    >
      <span class="flex size-5 shrink-0 cursor-grab items-center justify-center text-muted-foreground active:cursor-grabbing" :title="$ts('information.editor.drag')">
        <LucideGripVertical class="size-3.5" aria-hidden="true" />
      </span>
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
        <DropdownMenuContent align="end" class="w-48">
          <DropdownMenuItem v-for="item in steps" :key="item.step" :disabled="!item.possible" @select="context.step(node.block.id, item.step)">
            <component :is="item.icon" aria-hidden="true" />
            {{ $t(`information.editor.steps.${item.step}`) }}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem class="text-destructive focus:text-destructive" @select="context.remove(node.block.id)">
            <LucideTrash2 aria-hidden="true" />
            {{ $t("information.editor.delete-block") }}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>

    <ul v-if="node.block.type === 'chapter'">
      <template v-for="(child, index) in node.children" :key="child.block.id">
        <InformationEditorDropGap :parent-id="node.block.id" :index="index" :depth="node.depth + 1" />
        <InformationEditorTreeNode :node="child" />
      </template>
      <InformationEditorDropGap :parent-id="node.block.id" :index="node.children.length" :depth="node.depth + 1" />
    </ul>
  </li>
</template>

<script lang="ts" setup>
import type { Component } from "vue";
import { combine } from "@atlaskit/pragmatic-drag-and-drop/combine";
import { draggable, dropTargetForElements } from "@atlaskit/pragmatic-drag-and-drop/element/adapter";
import { LucideArrowDown, LucideArrowUp, LucideIndentDecrease, LucideIndentIncrease } from "@lucide/vue";
import type { InfoMoveStep, InfoTreeNode } from "~/utils/infoTree";
import { editorTreeKey } from "./context";
import { isTreeDragSource, resolveDrop, type TreeDragSource, type TreeDropTarget } from "./dnd";
import { infoBlockIcon } from "./blocks";

// One row of the structure tree: drag it, drop onto it, or use its ⋯ menu.
const props = defineProps<{ node: InfoTreeNode }>();
const context = inject(editorTreeKey)!;
const { $ts } = useI18n();

const row = ref<HTMLElement | null>(null);
const dropOver = ref(false);
const icon = computed(() => infoBlockIcon(props.node.block.type));
const selected = computed(() => context.selectedId.value === props.node.block.id);
const dragged = computed(() => context.dragging.value?.kind === "info-block" && context.dragging.value.id === props.node.block.id);
const target = (): TreeDropTarget => ({ kind: "info-row", id: props.node.block.id });
const dropBlocked = computed(() => !!context.dragging.value && !dragged.value && !resolveDrop(context.tree.value, context.dragging.value, target()));

const label = computed(() => {
  const block = props.node.block;
  if (block.type === "chapter") return block.heading;
  if (block.type === "image") return block.caption;
  return textPreview(block.content);
});
const placeholder = computed(() => $ts(`information.editor.untitled.${props.node.block.type}`));

const steps = computed(() =>
  (
    [
      { step: "up", icon: LucideArrowUp },
      { step: "down", icon: LucideArrowDown },
      { step: "indent", icon: LucideIndentIncrease },
      { step: "outdent", icon: LucideIndentDecrease },
    ] as { step: InfoMoveStep; icon: Component }[]
  ).map((item) => ({ ...item, possible: !!placementForStep(context.tree.value, props.node.block.id, item.step) }))
);

watchEffect((onCleanup) => {
  const element = row.value;
  if (!element) return;
  onCleanup(
    combine(
      draggable({
        element,
        canDrag: () => !context.disabled.value,
        getInitialData: (): TreeDragSource => ({ kind: "info-block", id: props.node.block.id, type: props.node.block.type }),
      }),
      dropTargetForElements({
        element,
        getData: () => target(),
        canDrop: ({ source }) => isTreeDragSource(source.data) && !!resolveDrop(context.tree.value, source.data, target()),
        onDragEnter: () => (dropOver.value = true),
        onDragLeave: () => (dropOver.value = false),
        onDrop: () => (dropOver.value = false),
      })
    )
  );
});
</script>
