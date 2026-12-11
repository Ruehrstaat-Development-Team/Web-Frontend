<template>
  <!-- Justified rows: every tile grows in proportion to its aspect ratio, so a row shares one height.
       The filler after the last tile soaks up the free space of the last row, which keeps it unstretched. -->
  <ul class="flex flex-wrap gap-1.5 [--row-h:7.5rem] after:grow-[1000000] after:content-[''] sm:[--row-h:10rem] @5xl/main:[--row-h:12.5rem]">
    <li v-for="(item, index) in items" :key="item.id" class="relative min-w-0" :style="tileStyle(item)">
      <button
        type="button"
        class="group relative block size-full overflow-hidden bg-muted focus-visible:outline-none"
        :aria-label="item.title || $ts('image-by', { name: item.uploader?.cmdrName ?? $ts('unknown-cmdr') })"
        @click="$emit('open', index)"
      >
        <img
          v-if="item.image"
          :src="mediaUrl(item.image.urls.thumb)"
          :width="item.image.width"
          :height="item.image.height"
          alt=""
          loading="lazy"
          decoding="async"
          :class="['size-full object-cover motion-safe:transition-[transform,filter] motion-safe:duration-300 group-hover:brightness-110', item.hidden && 'opacity-50 grayscale']"
        />
        <LucideImageOff v-else class="absolute inset-0 m-auto size-6 text-muted-foreground" aria-hidden="true" />

        <span
          class="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-background/90 via-background/50 to-transparent px-3 pt-8 pb-2 text-left opacity-0 motion-safe:transition-opacity motion-safe:duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
        >
          <span class="min-w-0">
            <span v-if="item.title" class="block truncate text-sm font-medium text-foreground">{{ item.title }}</span>
            <span class="hud-readout block truncate text-[0.6875rem] text-muted-foreground">CMDR {{ item.uploader?.cmdrName ?? $t("unknown-cmdr") }}</span>
          </span>
          <span v-if="item.carrier" class="hud-readout shrink-0 text-[0.6875rem] text-highlight">{{ item.carrier.callsign }}</span>
        </span>
        <GalleryReticle />
      </button>
      <Badge v-if="item.hidden" variant="warning" class="pointer-events-none absolute top-2 left-2 bg-background/85">
        <LucideEyeOff aria-hidden="true" />
        {{ $t("hidden") }}
      </Badge>
    </li>
  </ul>
</template>

<script lang="ts" setup>
// The screenshot mosaic. Opening a tile is up to the page (the lightbox).
defineProps<{ items: GalleryImage[] }>();
defineEmits<{ open: [index: number] }>();

const mediaUrl = useMediaUrl();

function tileStyle(item: GalleryImage) {
  // Extreme panoramas or slivers would wreck the rows; clamp them and let object-cover crop.
  const ratio = item.image ? Math.min(Math.max(item.image.width / item.image.height, 0.5), 3) : 16 / 9;
  return { flexGrow: ratio, flexBasis: `calc(var(--row-h) * ${ratio})`, aspectRatio: String(ratio) };
}
</script>
