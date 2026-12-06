<template>
  <NodeViewWrapper as="span" :class="['rst-doclink', !target && 'rst-doclink-missing', selected && 'ring-2 ring-ring']" contenteditable="false">
    <LucideFileText class="size-3 self-center" aria-hidden="true" />
    {{ target ? target.title : $t("information.link-unavailable") }}
  </NodeViewWrapper>
</template>

<script lang="ts" setup>
import { LucideFileText } from "@lucide/vue";
import { NodeViewWrapper, nodeViewProps } from "@tiptap/vue-3";
import type { DocLinkOptions } from "./docLink";

// A document link chip inside the editor. Inert here; the reader makes it a link.
const props = defineProps(nodeViewProps);
const target = computed(() => (props.extension.options as DocLinkOptions).resolve(props.node.attrs.id));
</script>
