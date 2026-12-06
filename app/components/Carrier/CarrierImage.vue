<template>
  <div :class="cn('relative isolate overflow-hidden bg-muted', props.class)">
    <img v-if="src && !failed" :src="src" alt="" loading="lazy" decoding="async" class="absolute inset-0 size-full object-cover" @error="failed = true" />
    <!-- Placeholder until an image exists: tonal grid, subtle accent, category glyph and callsign -->
    <div v-else class="absolute inset-0 hud-grid" aria-hidden="true">
      <div class="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,color-mix(in_oklab,var(--primary)_18%,transparent),transparent_62%)]" />
      <component :is="glyph" class="absolute -right-4 -bottom-6 size-36 text-primary/20" :stroke-width="1" />
      <span class="hud-readout absolute bottom-3 left-4 text-xs tracking-[0.2em] text-highlight/90">{{ carrier.callsign }}</span>
    </div>
    <div class="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-card/80 to-transparent" aria-hidden="true" />
    <slot />
  </div>
</template>

<script lang="ts" setup>
import type { HTMLAttributes } from "vue";
import { LucidePackage, LucideRocket, LucideShield, LucideWrench } from "@lucide/vue";
import { cn } from "@/lib/utils";

const props = withDefaults(defineProps<{ carrier: Carrier; kind?: "thumbnail" | "banner"; class?: HTMLAttributes["class"] }>(), { kind: "thumbnail" });

const { imageUrl } = useMoria();
const failed = ref(false);
const src = computed(() => imageUrl("carrier", props.carrier.id, props.kind));
watch(src, () => (failed.value = false));

const glyphs: Record<CarrierCategory, typeof LucideRocket> = { flagship: LucideShield, freighter: LucidePackage, supportvessel: LucideWrench, other: LucideRocket };
const glyph = computed(() => glyphs[props.carrier.category] ?? LucideRocket);
</script>
