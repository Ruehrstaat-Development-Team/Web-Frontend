<template>
  <div class="min-w-0">
    <p class="hud-label text-muted-foreground">
      {{ label }}
    </p>
    <div class="mt-1 truncate text-base font-medium text-card-foreground">
      <slot>{{ value || $t("common.not-set") }}</slot>
    </div>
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
