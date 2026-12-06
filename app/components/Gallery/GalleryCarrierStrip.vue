<template>
  <section v-if="images.length" class="grid gap-4" aria-labelledby="carrier-screenshots">
    <div class="flex flex-wrap items-baseline justify-between gap-3">
      <HudSectionLabel id="carrier-screenshots" as="h2" :code="`${String(images.length).padStart(2, '0')}${hasMore ? '+' : ''}`">{{ $t("screenshots.title") }}</HudSectionLabel>
      <i18n-link :to="{ name: 'gallery', query: { carrier: carrierId } }" :class="buttonVariants({ variant: 'tertiary', size: 'sm' })">
        {{ $t("screenshots.all") }}
      </i18n-link>
    </div>
    <ul class="-mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-2">
      <li v-for="item in images" :key="item.id" class="relative shrink-0 snap-start">
        <i18n-link
          :to="{ name: 'gallery', query: { carrier: carrierId, image: item.id } }"
          class="group relative block h-36 overflow-hidden bg-muted focus-visible:outline-none sm:h-44"
          :style="{ aspectRatio: String(ratio(item)) }"
          :aria-label="item.title || (item.uploader?.cmdrName ? $ts('screenshots.by', { name: item.uploader.cmdrName }) : $ts('screenshots.title'))"
        >
          <img v-if="item.image" :src="mediaUrl(item.image.urls.thumb)" alt="" loading="lazy" decoding="async" class="size-full object-cover" :class="item.hidden && 'opacity-50 grayscale'" />
          <GalleryReticle />
        </i18n-link>
        <Badge v-if="item.hidden" variant="warning" class="pointer-events-none absolute top-2 left-2 bg-background/85">
          <LucideEyeOff aria-hidden="true" />
          {{ $t("screenshots.hidden") }}
        </Badge>
      </li>
    </ul>
  </section>
</template>

<script lang="ts" setup>
import { buttonVariants } from "@/components/ui/button";

// The newest screenshots linked to a carrier, for its detail page. Renders nothing while loading,
// when there are none, or when they can't be loaded: the strip is an extra, not the page's content.
const props = defineProps<{ carrierId: string }>();

const { $api } = useNuxtApp();
const galleryApi = galleryRepository($api);
const { ready, isLoggedIn } = useAuth();
const mediaUrl = useMediaUrl();

const { data } = useAsyncData(
  () => `carrier-screenshots-${props.carrierId}`,
  async () => {
    await ready();
    return galleryApi.listImages({ carrier: props.carrierId }, isLoggedIn.value);
  },
  { lazy: true, default: () => null, watch: [isLoggedIn] }
);

const images = computed(() => data.value?.items ?? []);
const hasMore = computed(() => !!data.value?.nextCursor);

function ratio(item: GalleryImage) {
  return item.image ? Math.min(Math.max(item.image.width / item.image.height, 0.5), 3) : 16 / 9;
}
</script>
