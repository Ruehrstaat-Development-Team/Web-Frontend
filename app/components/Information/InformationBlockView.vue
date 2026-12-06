<template>
  <section v-if="node.block.type === 'chapter'" :id="`block-${node.block.id}`" class="scroll-mt-6" :class="node.depth === 0 ? 'mt-12 first:mt-0' : 'mt-8'">
    <component
      :is="headingTag"
      :class="['flex items-baseline gap-3 font-headline font-bold tracking-tight', node.depth === 0 && 'text-2xl uppercase', node.depth === 1 && 'text-xl', node.depth >= 2 && 'text-lg']"
    >
      <span class="hud-readout shrink-0 text-[0.7em] font-normal text-highlight">{{ node.number }}</span>
      <span class="min-w-0">{{ node.block.heading || $t("information.untitled-chapter") }}</span>
    </component>
    <div class="mt-4">
      <InformationBlockView v-for="child in node.children" :key="child.block.id" :node="child" :links="links" @open-image="$emit('openImage', $event)" />
    </div>
  </section>

  <div v-else-if="node.block.type === 'text'" :id="`block-${node.block.id}`" class="mt-4 scroll-mt-6 first:mt-0">
    <InformationRichText :content="node.block.content" :links="links" />
  </div>

  <figure v-else-if="node.block.image" :id="`block-${node.block.id}`" class="mt-6 scroll-mt-6 first:mt-0">
    <button
      type="button"
      class="group relative block w-full overflow-hidden bg-card focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      :aria-label="$ts('information.open-image')"
      @click="$emit('openImage', node.block)"
    >
      <img
        :src="mediaUrl(node.block.image.urls.thumb)"
        :srcset="`${mediaUrl(node.block.image.urls.thumb)} 640w, ${mediaUrl(node.block.image.urls.display)} 2560w`"
        sizes="(min-width: 64rem) 48rem, 100vw"
        :width="node.block.image.width"
        :height="node.block.image.height"
        :alt="node.block.caption"
        loading="lazy"
        class="h-auto w-full transition-transform duration-300 group-hover:scale-[1.01]"
      />
      <span
        class="absolute right-3 bottom-3 flex size-8 items-center justify-center bg-background/80 text-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
      >
        <LucideMaximize2 class="size-4" aria-hidden="true" />
      </span>
    </button>
    <figcaption v-if="node.block.caption" class="mt-2 text-sm text-muted-foreground">{{ node.block.caption }}</figcaption>
  </figure>
</template>

<script lang="ts" setup>
import type { InfoTreeNode } from "~/utils/infoTree";

// One block of a document in reading order; chapters render their children recursively.
const props = defineProps<{ node: InfoTreeNode; links: Record<string, InfoLinkTarget> }>();
defineEmits<{ openImage: [block: InfoBlock] }>();

const mediaUrl = useMediaUrl();
/** h2 for chapters, h3 for sections, h4 for subsections (the page title is the h1). */
const headingTag = computed(() => `h${Math.min(props.node.depth + 2, 4)}`);
</script>
