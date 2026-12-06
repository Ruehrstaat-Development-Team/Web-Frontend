<template>
  <div :role="variant === 'error' ? 'alert' : 'status'" :class="cn('flex gap-3 border-l-2 px-4 py-3 text-sm', styles[variant], props.class)">
    <component :is="icons[variant]" class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
    <div class="min-w-0 flex-1 space-y-1">
      <p v-if="title" class="font-headline font-semibold uppercase tracking-wide">{{ title }}</p>
      <div class="text-foreground/90"><slot /></div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import type { HTMLAttributes } from "vue";
import { CircleAlert, CircleCheck, Info, TriangleAlert } from "@lucide/vue";
import { cn } from "@/lib/utils";

// Inline status line for forms: errors next to the action that caused them, not only as toasts.
const props = withDefaults(defineProps<{ variant?: "error" | "success" | "info" | "warning"; title?: string; class?: HTMLAttributes["class"] }>(), {
  variant: "info",
});

const styles = {
  error: "border-destructive bg-destructive/10 text-destructive",
  success: "border-success bg-success/10 text-success",
  info: "border-primary bg-primary/10 text-highlight",
  warning: "border-warning bg-warning/10 text-warning",
};
const icons = { error: CircleAlert, success: CircleCheck, info: Info, warning: TriangleAlert };
</script>
