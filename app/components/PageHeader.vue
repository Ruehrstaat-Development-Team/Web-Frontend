<template>
  <header class="relative mx-auto pt-16 maxWidth" :class="maxWidth">
    <i18n-link v-if="backNavigationName" :to="{ name: backNavigationName }" :class="cn(buttonVariants({ variant: 'tertiary', size: 'sm' }), 'mb-6 px-0')">
      <LucideArrowLeft aria-hidden="true" />
      {{ $t("common.back") }}
    </i18n-link>
    <div class="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
      <div class="min-w-0">
        <HudSectionLabel v-if="label" :code="labelCode" class="mb-3">{{ label }}</HudSectionLabel>
        <h1 class="font-headline text-3xl font-bold leading-[1.05] tracking-[-0.03em] text-foreground break-words sm:text-4xl lg:text-5xl">
          {{ pageTitle }}
        </h1>
        <p v-if="description" class="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground">
          {{ description }}
        </p>
      </div>
      <div v-if="$slots.readout || $slots.buttons" class="flex shrink-0 flex-col items-start gap-4 md:items-end">
        <slot name="readout" />
        <div v-if="$slots.buttons" class="flex flex-wrap items-center gap-2">
          <slot name="buttons" />
        </div>
      </div>
    </div>
    <div class="relative mt-8 h-px bg-border" aria-hidden="true">
      <div class="absolute top-0 left-0 h-0.5 w-10 bg-primary" />
    </div>
  </header>
</template>

<script lang="ts" setup>
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

// Page header: optional kicker, display title, description, and optional right-side readout/actions.
defineProps({
  pageTitle: {
    type: String,
    required: true,
  },
  label: {
    type: String,
    default: null,
  },
  labelCode: {
    type: String,
    default: undefined,
  },
  description: {
    type: String,
    default: null,
  },
  maxWidth: {
    type: String,
    default: "w-[100em]",
  },
  backNavigationName: {
    type: String,
    default: null,
  },
});
</script>

<style lang="scss" scoped>
.maxWidth {
  max-width: calc(90% - calc(var(--spacing) * 7));
}
</style>
