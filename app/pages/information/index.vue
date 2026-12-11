<template>
  <PageHeader :page-title="$ts('title')" :label="$ts('label')" :description="$ts('description')">
    <template #readout>
      <HudStat :label="$ts('stat-documents')" :value="allDocuments ? allDocuments.length : null" size="lg" tone="highlight" align="end" />
    </template>
    <template v-if="isStaff" #buttons>
      <i18n-link :to="{ name: 'information-import' }" :class="buttonVariants({ variant: 'secondary' })">
        <LucideFileUp aria-hidden="true" />
        {{ $t("import") }}
      </i18n-link>
      <Button variant="primary" @click="createOpen = true">
        <LucidePlus />
        {{ $t("create") }}
      </Button>
    </template>
  </PageHeader>

  <PageContent class="pb-16">
    <div class="grid gap-10">
      <div class="flex flex-wrap items-center gap-2">
        <div class="relative min-w-48 flex-1 sm:max-w-md">
          <LucideSearch class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input v-model="search" type="search" :placeholder="$ts('search')" :aria-label="$ts('search')" class="pl-9" />
        </div>
        <Select v-model="category">
          <SelectTrigger class="w-60" :aria-label="$ts('filter-category')">
            <LucideFilter class="text-muted-foreground" aria-hidden="true" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{{ $t("all-categories") }}</SelectItem>
            <SelectItem v-for="entry in INFO_CATEGORIES" :key="entry.key" :value="entry.key">{{ $t(`info-category.${entry.key}`) }}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <HudAlert v-if="error" variant="error" :title="$ts('load-failed')">
        {{ message(error) }}
        <Button variant="tertiary" size="sm" class="ml-1 px-0" @click="refresh()">{{ $t("retry") }}</Button>
      </HudAlert>

      <div v-else-if="!documents" class="grid gap-4 @2xl/main:grid-cols-2 @6xl/main:grid-cols-3" aria-hidden="true">
        <Skeleton v-for="n in 6" :key="n" class="h-40 rounded-none" />
      </div>

      <!-- Overview: categories, then every document by category -->
      <template v-else-if="!filtering">
        <section class="grid gap-4" aria-labelledby="info-categories">
          <HudSectionLabel id="info-categories" as="h2">{{ $t("categories") }}</HudSectionLabel>
          <ul class="grid grid-cols-2 gap-2 @2xl/main:grid-cols-3 @5xl/main:grid-cols-4 @7xl/main:grid-cols-5">
            <li v-for="entry in INFO_CATEGORIES" :key="entry.key">
              <button
                type="button"
                :class="[
                  'flex w-full items-center gap-3 bg-card p-3 text-left transition-colors hud-chamfer-sm hover:bg-surface-bright focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                  !counts[entry.key] && 'opacity-60',
                ]"
                @click="category = entry.key"
              >
                <span class="flex size-9 shrink-0 items-center justify-center bg-primary/12 text-highlight hud-chamfer-sm">
                  <component :is="entry.icon" class="size-4.5" aria-hidden="true" />
                </span>
                <span class="min-w-0 flex-1 truncate text-sm font-medium">{{ $t(`info-category.${entry.key}`) }}</span>
                <span class="hud-readout text-sm text-muted-foreground">{{ $tn(counts[entry.key] ?? 0) }}</span>
              </button>
            </li>
          </ul>
        </section>

        <div v-if="!documents.length" class="grid place-items-center gap-3 py-12 text-center">
          <LucideDatabase class="size-10 text-muted-foreground" aria-hidden="true" />
          <p class="text-muted-foreground">{{ $t(isStaff ? "empty-staff" : "empty") }}</p>
        </div>

        <section v-for="group in groups" :key="group.category" class="grid gap-4" :aria-labelledby="`info-${group.category}`">
          <HudSectionLabel :id="`info-${group.category}`" as="h2" :code="String(group.documents.length).padStart(2, '0')">{{ $t(`info-category.${group.category}`) }}</HudSectionLabel>
          <div class="grid gap-4 @2xl/main:grid-cols-2 @6xl/main:grid-cols-3">
            <InformationDocumentCard v-for="document in group.documents" :key="document.id" :document="document" />
          </div>
        </section>
      </template>

      <!-- Search or category filter -->
      <section v-else class="grid gap-4" aria-labelledby="info-results">
        <div class="flex flex-wrap items-baseline justify-between gap-3">
          <HudSectionLabel id="info-results" as="h2" :code="String(filtered.length).padStart(2, '0')">
            {{ category === "all" ? $t("results") : $t(`info-category.${category}`) }}
          </HudSectionLabel>
          <Button variant="tertiary" size="sm" @click="resetFilters">{{ $t("show-all") }}</Button>
        </div>
        <p class="sr-only" role="status">{{ $t("results-count", { count: filtered.length }) }}</p>
        <div v-if="filtered.length" class="grid gap-4 @2xl/main:grid-cols-2 @6xl/main:grid-cols-3">
          <InformationDocumentCard v-for="document in filtered" :key="document.id" :document="document" />
        </div>
        <p v-else class="py-8 text-center text-sm text-muted-foreground">{{ $t("no-match") }}</p>
      </section>
    </div>
  </PageContent>

  <Dialog v-model:open="createOpen">
    <DialogContent class="max-w-xl">
      <DialogHeader>
        <HudSectionLabel>{{ $t("label") }}</HudSectionLabel>
        <DialogTitle>{{ $t("create") }}</DialogTitle>
        <DialogDescription>{{ $t("create-description") }}</DialogDescription>
      </DialogHeader>
      <InformationDocumentForm @cancel="createOpen = false" @saved="onCreated" />
    </DialogContent>
  </Dialog>
</template>

<script lang="ts" setup>
import { LucideDatabase, LucideFileUp, LucideFilter } from "@lucide/vue";
import { refDebounced } from "@vueuse/core";
import { buttonVariants } from "@/components/ui/button";

const { $api, $localeRoute } = useNuxtApp();
const { $ts } = useI18n();
const infoApi = informationRepository($api);
const { ready, isLoggedIn, isStaff } = useAuth();
const { message } = useApiError();
const route = useRoute();
const router = useRouter();

useHead({
  title: () => `${$ts("title")} | Ruehrstaat Squadron`,
  meta: [{ name: "description", content: () => $ts("description") }],
});

// Search and category live in the URL, so a filtered list can be shared.
const isCategory = (value: unknown): value is InfoCategory => INFO_CATEGORIES.some((entry) => entry.key === value);
const search = ref(typeof route.query.q === "string" ? route.query.q : "");
const category = ref<InfoCategory | "all">(isCategory(route.query.category) ? route.query.category : "all");
const query = refDebounced(
  computed(() => search.value.trim()),
  300
);
watch([query, category], ([q, c]) => {
  router.replace({ query: { ...route.query, q: q || undefined, category: c === "all" ? undefined : c } });
});

/** Signed-in users also get the members-only and staff documents they may read. */
const {
  data: allDocuments,
  error,
  refresh,
} = useAsyncData(
  "info-documents",
  async () => {
    await ready();
    return infoApi.listDocuments(undefined, isLoggedIn.value);
  },
  { lazy: true, default: () => null, watch: [isLoggedIn] }
);
const { data: searchResults } = useAsyncData(
  "info-documents-search",
  async () => {
    if (!query.value) return null;
    await ready();
    return infoApi.listDocuments({ q: query.value }, isLoggedIn.value);
  },
  { lazy: true, default: () => null, watch: [query, isLoggedIn] }
);

const filtering = computed(() => !!query.value || category.value !== "all");
const documents = computed(() => (query.value ? searchResults.value : allDocuments.value));
const filtered = computed(() => (documents.value ?? []).filter((doc) => category.value === "all" || doc.category === category.value));

const counts = computed(() => {
  const result: Partial<Record<InfoCategory, number>> = {};
  for (const doc of allDocuments.value ?? []) result[doc.category] = (result[doc.category] ?? 0) + 1;
  return result;
});
const groups = computed(() =>
  INFO_CATEGORIES.map((entry) => ({ category: entry.key, documents: (allDocuments.value ?? []).filter((doc) => doc.category === entry.key) })).filter((group) => group.documents.length)
);

function resetFilters() {
  search.value = "";
  category.value = "all";
}

const createOpen = ref(false);
async function onCreated(document: InfoDocument) {
  createOpen.value = false;
  await navigateTo($localeRoute({ name: "information-id-edit", params: { id: document.id } }));
}
</script>
