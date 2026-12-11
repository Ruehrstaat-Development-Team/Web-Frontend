<template>
  <span
    :role="label ? 'img' : undefined"
    :aria-label="label"
    :aria-hidden="label ? undefined : 'true'"
    class="tinted-image block"
    :style="{ maskImage: `url(${src})`, maskPosition: align === 'start' ? 'left center' : 'center' }"
  />
</template>

<script lang="ts" setup>
/**
 * Draws a single-colour image (the logo mark, the wordmark) in the current text colour,
 * so each theme can recolour it through a token instead of shipping a recoloured file.
 * Give it a size; leave `label` out for decorative images.
 */
withDefaults(defineProps<{ src: string; label?: string; align?: "center" | "start" }>(), { label: undefined, align: "center" });
</script>

<style scoped>
.tinted-image {
  background-color: currentColor;
  mask-size: contain;
  mask-repeat: no-repeat;
}
</style>
