<template>
  <header class="mb-8 flex flex-col gap-4 border-b border-border/60 pb-6 sm:flex-row sm:items-end sm:justify-between">
    <div class="min-w-0">
      <HudSectionLabel :code="code" class="mb-3">{{ label }}</HudSectionLabel>
      <h2 :id="id" class="font-headline text-3xl font-bold uppercase tracking-tight sm:text-4xl">{{ title }}</h2>
      <p v-if="description" class="mt-3 max-w-2xl text-muted-foreground">{{ description }}</p>
    </div>
    <slot />
  </header>
</template>

<script lang="ts" setup>
// Heading of a home section: kicker, uppercase title, short description, optional action on the right.
defineProps<{ id: string; label: string; code: string; title: string; description?: string }>();
</script>
