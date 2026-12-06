<template>
  <header class="mb-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
    <div class="min-w-0">
      <HudSectionLabel class="mb-2.5">{{ label }}</HudSectionLabel>
      <h2 :id="id" class="font-headline text-2xl font-bold tracking-[-0.025em] sm:text-3xl">{{ title }}</h2>
      <p v-if="description" class="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">{{ description }}</p>
    </div>
    <slot />
  </header>
</template>

<script lang="ts" setup>
// Heading of a home section: kicker, title, short description, optional action on the right.
defineProps<{ id: string; label: string; code: string; title: string; description?: string }>();
</script>
