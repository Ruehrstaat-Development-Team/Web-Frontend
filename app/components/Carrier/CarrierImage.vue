<template>
  <div :class="cn('relative isolate overflow-hidden bg-muted', props.class)">
    <img v-if="hasImage" :src="src ?? undefined" alt="" loading="lazy" decoding="async" class="absolute inset-0 size-full object-cover" @error="failed = true" />
    <!-- Subtle accent glow, over the image or the empty panel alike -->
    <div class="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,color-mix(in_oklab,var(--primary)_18%,transparent),transparent_62%)]" aria-hidden="true" />
    <!-- Category glyph with sensor rings. The rings share the glyph's box, so they stay centred on it at every size; the root's overflow-hidden clips them. -->
    <div class="absolute -right-4 -bottom-6 size-36" aria-hidden="true">
      <div :class="['sensor-rings absolute top-1/2 left-1/2 size-[64rem] -translate-x-1/2 -translate-y-1/2', hasImage && 'on-image']" />
      <CarrierGlyph :category="carrier.category" class="relative size-full text-primary/20" :stroke-width="1" />
    </div>
    <span v-if="!hasImage" class="hud-readout absolute bottom-3 left-4 text-xs tracking-[0.2em] text-highlight/90" aria-hidden="true">{{ carrier.callsign }}</span>
    <div class="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-card/80 to-transparent" aria-hidden="true" />
    <slot />
  </div>
</template>

<script lang="ts" setup>
import type { HTMLAttributes } from "vue";
import { cn } from "@/lib/utils";

const props = withDefaults(defineProps<{ carrier: Carrier; kind?: "thumbnail" | "banner"; class?: HTMLAttributes["class"] }>(), { kind: "thumbnail" });

const { imageUrl } = useMoria();
const failed = ref(false);
const src = computed(() => imageUrl("carrier", props.carrier.id, props.kind));
watch(src, () => (failed.value = false));
const hasImage = computed(() => !!src.value && !failed.value);
</script>

<style scoped>
/* Scanner rings around the glyph, fading out with distance; a different texture from the page grid, so the panel stands apart from the page. */
.sensor-rings {
  --ring-line: color-mix(in oklab, var(--foreground) 6%, transparent);
  background-image: repeating-radial-gradient(circle at center, transparent 0 15px, var(--ring-line) 15px 16px);
  mask-image: radial-gradient(circle closest-side, #000 10%, transparent);
}

/* Over a photo the rings can't follow the theme: carrier shots are mostly dark space, so they stay light in both themes. */
.sensor-rings.on-image {
  --ring-line: rgb(255 255 255 / 0.07);
}
</style>
