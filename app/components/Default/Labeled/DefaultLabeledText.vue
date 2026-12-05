<template>
  <div class="min-w-0">
    <p class="hud-label text-muted-foreground">
      {{ label }}
    </p>
    <p class="mt-1 truncate text-base font-medium text-card-foreground">
      {{ value || "—" }}
    </p>
  </div>
</template>

<script lang="ts" setup>
defineProps({
  label: {
    type: String,
    required: false,
  },
  value: {
    type: String,
    required: false,
  },
});
</script>
