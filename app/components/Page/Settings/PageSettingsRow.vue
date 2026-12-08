<template>
  <!-- One setting: its name and current value on one line, the action at the end. Editing opens in place below. -->
  <div :id="id" :class="cn('relative scroll-mt-24 border-t border-border px-6 py-3.5 transition-colors', open && $slots.editor && 'bg-muted/40')">
    <span v-if="open && $slots.editor" class="absolute inset-y-0 left-0 w-0.5 bg-primary" aria-hidden="true" />
    <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
      <div class="min-w-0 flex-1 basis-40 @lg/panel:flex @lg/panel:items-baseline @lg/panel:gap-4">
        <h3 :id="labelId" class="text-sm font-medium @lg/panel:w-48 @lg/panel:shrink-0">{{ label }}</h3>
        <div class="mt-0.5 min-w-0 text-sm text-muted-foreground @lg/panel:mt-0">
          <slot />
        </div>
      </div>
      <div v-if="$slots.action" ref="actionEl" class="ms-auto flex shrink-0 flex-wrap items-center justify-end gap-2">
        <slot name="action" />
      </div>
    </div>
    <div v-if="$slots.body" class="mt-3">
      <slot name="body" />
    </div>
    <div
      v-if="open && $slots.editor"
      ref="editorEl"
      role="group"
      :aria-labelledby="labelId"
      class="mt-4 grid gap-4 pb-1.5 animate-in fade-in slide-in-from-top-1 duration-200 motion-reduce:animate-none @lg/panel:ps-52"
      @keydown.esc.stop="close"
    >
      <slot name="editor" />
    </div>
  </div>
</template>

<script lang="ts" setup>
import { cn } from "@/lib/utils";

const props = defineProps<{ label: string; id?: string }>();
const open = defineModel<boolean>("open", { default: false });

const labelId = useId();
const actionEl = ref<HTMLElement | null>(null);
const editorEl = ref<HTMLElement | null>(null);

function close() {
  open.value = false;
}

// Opening moves focus into the editor; closing hands it back to the row's action.
watch(open, async (value) => {
  await nextTick();
  if (value) {
    editorEl.value?.querySelector<HTMLElement>("input:not([type=hidden]):not([tabindex='-1']), select, textarea, button")?.focus();
    return;
  }
  const active = document.activeElement;
  if (!active || active === document.body || !document.contains(active)) actionEl.value?.querySelector<HTMLElement>("button, a")?.focus();
});

defineExpose({ id: props.id });
</script>
