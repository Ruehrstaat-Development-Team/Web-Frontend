<template>
  <!-- A ghost block where the new block will appear: its indentation is the new block's nesting level. -->
  <div
    role="group"
    :aria-label="label"
    class="border-l-2 border-dashed border-highlight bg-primary/5 py-2 pr-2 pl-3 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-top-1"
    @keydown.esc="closable && $emit('close')"
  >
    <div class="mb-2 flex min-h-8 items-center gap-2 text-xs text-muted-foreground">
      <LucidePlus class="size-3.5 shrink-0 text-highlight" aria-hidden="true" />
      <span class="hud-label min-w-0 truncate">{{ label }}</span>
      <button
        v-if="closable"
        type="button"
        class="ml-auto flex size-8 shrink-0 items-center justify-center transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        :aria-label="$ts('information.editor.insert-cancel')"
        @click="$emit('close')"
      >
        <LucideX class="size-4" aria-hidden="true" />
      </button>
    </div>
    <div ref="choices" class="grid grid-cols-3 gap-1.5">
      <button
        v-for="type in INFO_BLOCK_TYPES"
        :key="type"
        type="button"
        :disabled="disabled || !allowed(type)"
        class="flex flex-col items-center gap-1.5 border border-border bg-card px-2 py-3 text-xs font-medium transition-colors hover:border-primary/60 hover:text-highlight focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-40"
        @click="$emit('pick', type)"
      >
        <component :is="infoBlockIcon(type)" class="size-4" aria-hidden="true" />
        {{ $t(`information.editor.types.${type}`) }}
      </button>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { LucideX } from "@lucide/vue";
import { INFO_BLOCK_TYPES, infoBlockIcon } from "./blocks";

// Pick the type of a new block right where you are working. `allowed` greys out what can't go here,
// such as a chapter nested deeper than the limit.
const props = defineProps<{ label: string; allowed: (type: InfoBlockType) => boolean; closable?: boolean; disabled?: boolean; autofocus?: boolean }>();
defineEmits<{ pick: [type: InfoBlockType]; close: [] }>();

// Opened on purpose: move focus into it, so a keyboard user can pick right away and Esc closes it.
const choices = ref<HTMLElement | null>(null);
onMounted(() => {
  if (props.autofocus) choices.value?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus({ preventScroll: true });
});
</script>
