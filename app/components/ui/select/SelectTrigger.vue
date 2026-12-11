<script setup lang="ts">
import type { HTMLAttributes } from "vue";
import { reactiveOmit } from "@vueuse/core";
import { ChevronDown } from "@lucide/vue";
import { SelectIcon, SelectTrigger, type SelectTriggerProps, useForwardProps } from "reka-ui";
import { cn } from "@/lib/utils";

const props = defineProps<SelectTriggerProps & { class?: HTMLAttributes["class"] }>();

const delegatedProps = reactiveOmit(props, "class");

const forwardedProps = useForwardProps(delegatedProps);
</script>

<template>
  <SelectTrigger
    v-bind="forwardedProps"
    :class="
      cn(
        'flex h-10 w-full cursor-pointer items-center justify-between border-0 border-b border-l-2 border-input bg-muted/60 px-3 py-2 text-sm text-start text-foreground transition-[background-color,border-color,box-shadow] data-[placeholder]:text-muted-foreground/70 focus:outline-none focus-visible:border-highlight focus-visible:bg-muted focus-visible:shadow-[inset_0_-1px_0_var(--highlight)] data-[state=open]:border-highlight aria-invalid:border-destructive disabled:cursor-not-allowed disabled:opacity-50 [&>span]:truncate',
        props.class
      )
    "
  >
    <slot />
    <SelectIcon as-child>
      <ChevronDown class="w-4 h-4 opacity-50 shrink-0" />
    </SelectIcon>
  </SelectTrigger>
</template>
