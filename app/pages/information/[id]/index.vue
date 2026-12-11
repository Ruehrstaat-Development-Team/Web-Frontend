<template>
  <PageHeader
    :page-title="document?.title ?? (notFound ? $ts('not-found-title') : '…')"
    :label="document ? $ts(`info-category.${document.category}`) : $ts('label')"
    :description="document?.summary || undefined"
    back-navigation-name="information"
  >
    <template v-if="document" #readout>
      <InformationVisibilityBadge :visibility="document.visibility" />
    </template>
    <template v-if="document && isStaff" #buttons>
      <i18n-link :to="{ name: 'information-id-edit', params: { id: document.id } }" :class="buttonVariants({ variant: 'secondary' })">
        <LucidePen aria-hidden="true" />
        {{ $t("common.edit") }}
      </i18n-link>
    </template>
  </PageHeader>

  <PageContent class="pb-16">
    <!-- Missing, or not readable by this viewer: the API answers both with I2001. -->
    <div v-if="notFound" class="grid place-items-center gap-4 py-16 text-center">
      <LucideFileQuestion class="size-10 text-muted-foreground" aria-hidden="true" />
      <p class="max-w-md text-muted-foreground">{{ $t(isLoggedIn ? "not-found" : "not-found-visitor") }}</p>
      <div class="flex flex-wrap justify-center gap-2">
        <i18n-link v-if="!isLoggedIn" :to="{ name: 'login', query: { redirect: route.fullPath } }" :class="buttonVariants({ variant: 'primary' })">{{ $t("login") }}</i18n-link>
        <i18n-link :to="{ name: 'information' }" :class="buttonVariants({ variant: 'secondary' })">{{ $t("to-list") }}</i18n-link>
      </div>
    </div>

    <HudAlert v-else-if="error" variant="error" :title="$ts('load-failed')">
      {{ message(error) }}
      <Button variant="tertiary" size="sm" class="ml-1 px-0" @click="refresh()">{{ $t("retry") }}</Button>
    </HudAlert>

    <div v-else-if="!document" class="grid max-w-3xl gap-4" aria-hidden="true">
      <Skeleton class="h-6 w-1/3 rounded-none" />
      <Skeleton v-for="n in 4" :key="n" class="h-24 rounded-none" />
    </div>

    <div v-else class="grid items-start gap-10 @5xl/main:grid-cols-[minmax(0,1fr)_16rem]">
      <article class="min-w-0 max-w-3xl">
        <p class="hud-readout mb-8 text-xs text-muted-foreground">
          {{ editedLine }}
        </p>

        <p v-if="!tree.roots.length" class="py-8 text-muted-foreground">{{ $t(isStaff ? "empty-staff" : "empty") }}</p>

        <InformationBlockView v-for="node in tree.roots" :key="node.block.id" :node="node" :links="document.links" @open-image="openImage" />

        <section v-if="document.backlinks.length" class="mt-14 grid gap-4 border-t border-border pt-8" aria-labelledby="info-backlinks">
          <HudSectionLabel id="info-backlinks" as="h2">{{ $t("backlinks") }}</HudSectionLabel>
          <ul class="grid gap-2">
            <li v-for="link in document.backlinks" :key="link.id">
              <i18n-link
                :to="{ name: 'information-id', params: { id: link.id } }"
                class="group flex items-center gap-3 bg-card px-4 py-3 transition-colors hud-chamfer-sm hover:bg-surface-bright focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <component :is="infoCategoryIcon(link.category)" class="size-4 shrink-0 text-highlight" aria-hidden="true" />
                <span class="min-w-0 flex-1 truncate font-medium group-hover:text-highlight">{{ link.title }}</span>
                <InformationVisibilityBadge :visibility="link.visibility" />
              </i18n-link>
            </li>
          </ul>
        </section>
      </article>

      <!-- Table of contents -->
      <nav v-if="chapters.length" class="sticky top-6 order-first hidden @5xl/main:order-none @5xl/main:block" :aria-label="$ts('contents')">
        <HudSectionLabel as="h2" class="mb-3">{{ $t("contents") }}</HudSectionLabel>
        <ol class="grid gap-0.5 border-l border-border">
          <li v-for="chapter in chapters" :key="chapter.block.id">
            <a
              :href="`#block-${chapter.block.id}`"
              :class="[
                '-ml-px flex gap-2 border-l-2 py-1 pr-2 text-sm transition-colors',
                chapter.block.id === activeChapter ? 'border-primary text-highlight' : 'border-transparent text-muted-foreground hover:text-foreground',
              ]"
              :style="{ paddingLeft: `${0.75 + chapter.depth * 0.75}rem` }"
              :aria-current="chapter.block.id === activeChapter ? 'location' : undefined"
              @click.prevent="scrollToBlock(chapter.block.id)"
            >
              <span class="hud-readout shrink-0 text-xs leading-5">{{ chapter.number }}</span>
              <span class="min-w-0">{{ chapter.block.heading || $t("untitled-chapter") }}</span>
            </a>
          </li>
        </ol>
      </nav>
    </div>
  </PageContent>

  <!-- Image viewer -->
  <Dialog v-model:open="viewerOpen">
    <DialogContent class="max-w-[min(96vw,110rem)] gap-3 p-3 sm:p-4">
      <DialogTitle class="sr-only">{{ viewerBlock?.caption || $t("image") }}</DialogTitle>
      <DialogDescription class="sr-only">{{ $t("image-viewer") }}</DialogDescription>
      <template v-if="viewerBlock?.image">
        <img :src="mediaUrl(viewerBlock.image.urls.display)" :alt="viewerBlock.caption" class="max-h-[80vh] w-full object-contain" />
        <div class="flex flex-wrap items-center justify-between gap-3">
          <p class="text-sm text-muted-foreground">{{ viewerBlock.caption }}</p>
          <a :href="mediaUrl(viewerBlock.image.urls.original)" target="_blank" rel="noopener" :class="buttonVariants({ variant: 'tertiary', size: 'sm' })">
            <LucideExternalLink aria-hidden="true" />
            {{ $t("open-original") }}
          </a>
        </div>
      </template>
    </DialogContent>
  </Dialog>
</template>

<script lang="ts" setup>
import { LucideExternalLink, LucideFileQuestion } from "@lucide/vue";
import { useEventListener } from "@vueuse/core";
import { buttonVariants } from "@/components/ui/button";

const { $api } = useNuxtApp();
const { $ts } = useI18n();
const { date: formatDate } = useDates();
const route = useRoute();
const infoApi = informationRepository($api);
const { ready, isLoggedIn, isStaff } = useAuth();
const { message } = useApiError();
const mediaUrl = useMediaUrl();

const documentId = computed(() => String(route.params.id));

const {
  data: document,
  error,
  refresh,
} = useAsyncData(
  () => `info-document-${documentId.value}`,
  async () => {
    await ready();
    return infoApi.getDocument(documentId.value, isLoggedIn.value);
  },
  { lazy: true, default: () => null, watch: [isLoggedIn] }
);
const notFound = computed(() => isApiError(error.value, "I2001") || getHttpStatus(error.value) === 404);

useHead({
  title: () => `${document.value?.title ?? $ts("label")} | Ruehrstaat Squadron`,
  meta: [{ name: "description", content: () => document.value?.summary || $ts("label") }],
});

const tree = computed(() => buildInfoTree(document.value?.blocks ?? []));
const chapters = computed(() => tree.value.order.filter((node) => node.block.type === "chapter"));

const editedLine = computed(() => {
  const doc = document.value;
  if (!doc) return "";
  const date = formatDate(doc.updatedAt);
  const name = doc.updatedBy?.cmdrName ?? doc.createdBy?.cmdrName;
  return name ? $ts("edited-by", { name, date }) : $ts("edited", { date });
});

// Highlight the chapter being read: the last heading above the upper third of the screen.
const activeChapter = ref<string | null>(null);
function updateActiveChapter() {
  let current: string | null = null;
  for (const chapter of chapters.value) {
    const element = globalThis.document?.getElementById(`block-${chapter.block.id}`);
    if (!element) continue;
    if (element.getBoundingClientRect().top <= window.innerHeight / 3) current = chapter.block.id;
    else break;
  }
  activeChapter.value = current ?? chapters.value[0]?.block.id ?? null;
}
useEventListener(import.meta.client ? window : undefined, "scroll", updateActiveChapter, { passive: true, capture: true });
watch(chapters, () => nextTick(updateActiveChapter));
onMounted(updateActiveChapter);

function scrollToBlock(id: string) {
  globalThis.document?.getElementById(`block-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  history.replaceState(history.state, "", `#block-${id}`);
}

const viewerOpen = ref(false);
const viewerBlock = ref<InfoBlock | null>(null);
function openImage(block: InfoBlock) {
  viewerBlock.value = block;
  viewerOpen.value = true;
}
</script>
