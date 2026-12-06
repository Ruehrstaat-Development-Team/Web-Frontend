<template>
  <header class="space-y-2">
    <HudSectionLabel :code="code">{{ label }}</HudSectionLabel>
    <h1 class="font-headline text-2xl font-bold uppercase tracking-tight">{{ title }}</h1>
    <p v-if="description" class="text-sm text-muted-foreground">{{ description }}</p>
  </header>
</template>

<script lang="ts" setup>
// Title block for the single-purpose pages in the centered auth layout.
defineProps<{ label: string; title: string; code?: string; description?: string }>();
</script>
