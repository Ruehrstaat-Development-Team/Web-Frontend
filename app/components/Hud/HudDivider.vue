<template>
  <div class="flex items-center gap-3 text-muted-foreground" :role="$slots.default ? 'separator' : undefined">
    <div class="h-px flex-1 bg-border" />
    <span v-if="$slots.default" class="text-xs font-medium text-muted-foreground"><slot /></span>
    <div v-if="$slots.default" class="h-px flex-1 bg-border" />
  </div>
</template>
