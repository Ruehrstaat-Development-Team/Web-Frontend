<template>
  <template v-for="entry in numbered" :key="entry.key">
    <section v-if="entry.block.type === 'chapter'" :class="depth === 0 ? 'mt-12 first:mt-0' : 'mt-8'">
      <component
        :is="`h${Math.min(depth + 2, 4)}`"
        :class="['flex items-baseline gap-3 font-headline font-bold tracking-tight', depth === 0 && 'text-2xl', depth === 1 && 'text-xl', depth >= 2 && 'text-lg']"
      >
        <span class="hud-readout shrink-0 text-[0.7em] font-normal text-highlight">{{ entry.number }}</span>
        <span class="min-w-0">{{ entry.block.heading || $t("information.untitled-chapter") }}</span>
      </component>
      <div class="mt-4">
        <InformationImportPreviewBlocks :blocks="entry.block.blocks" :depth="depth + 1" :prefix="`${entry.number}.`" :links="links" :images="images" />
      </div>
    </section>

    <div v-else-if="entry.block.type === 'text'" class="mt-4 first:mt-0">
      <InformationRichText :content="entry.block.content" :links="links" />
    </div>

    <figure v-else class="mt-6 first:mt-0">
      <img v-if="images[entry.block.file]" :src="images[entry.block.file]" :alt="entry.block.caption" class="h-auto w-full bg-card" />
      <div v-else class="grid place-items-center gap-2 border border-dashed border-warning/60 bg-card px-6 py-10 text-center text-sm text-muted-foreground">
        <LucideImageOff class="size-6 text-warning" aria-hidden="true" />
        <span>{{ entry.block.file ? $t("preview.image-missing", { file: entry.block.file }) : $t("preview.image-none") }}</span>
      </div>
      <figcaption v-if="entry.block.caption" class="mt-2 text-sm text-muted-foreground">{{ entry.block.caption }}</figcaption>
    </figure>
  </template>
</template>

<script lang="ts" setup>
import type { InfoImportBlock } from "~/utils/infoImport";

// An imported draft's blocks, rendered like the reader (InformationBlockView) before they exist.
const props = withDefaults(
  defineProps<{
    blocks: InfoImportBlock[];
    links: Record<string, InfoLinkTarget>;
    /** Object URLs of the image files, by file key. */
    images: Record<string, string>;
    depth?: number;
    prefix?: string;
  }>(),
  { depth: 0, prefix: "" }
);

const numbered = computed(() => {
  let chapter = 0;
  return props.blocks.map((block, index) => ({ block, key: index, number: block.type === "chapter" ? `${props.prefix}${++chapter}` : "" }));
});
</script>
