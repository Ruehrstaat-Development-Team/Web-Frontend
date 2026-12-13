<template>
  <HudPanel v-if="row || canImport" :title="$ts('timetable.card.title')" :icon="LucideTrainTrack">
    <template #actions>
      <i18n-link v-if="row" :to="{ name: 'timetable-id', params: { id: row.id } }" class="flex items-center gap-1 text-xs font-medium text-highlight hover:underline">
        {{ $t("timetable.card.open") }}
        <LucideArrowRight class="size-3.5" aria-hidden="true" />
      </i18n-link>
    </template>

    <TimetableGlance v-if="row" :row="row" />

    <!-- The owner without a timetable -->
    <div v-else class="grid gap-3">
      <p class="text-sm text-muted-foreground">{{ $t("timetable.card.none") }}</p>
      <Button variant="secondary" size="sm" class="w-fit" @click="importOpen = true">
        <LucideRoute />
        {{ $t("timetable.import.open") }}
      </Button>
    </div>
  </HudPanel>

  <TimetableImportDialog v-if="canImport" v-model:open="importOpen" :carrier-id="carrierId" :countdown="board?.countdown" @imported="opened" />
</template>

<script lang="ts" setup>
import { LucideTrainTrack } from "@lucide/vue";

// The carrier's timetable on its page: where it is headed, how far along and how late. Its
// owner can plot or import one from here; the page may open that dialog too.
const props = defineProps<{ carrierId: string; canImport: boolean }>();

const { $api, $localeRoute } = useNuxtApp();
const timetableApi = timetableRepository($api);
const importOpen = defineModel<boolean>("importOpen", { default: false });

const { data: board, refresh } = useAsyncData(
  () => `timetable-carrier-${props.carrierId}`,
  () => timetableApi.board({ carrier: props.carrierId }),
  { lazy: true, default: () => null }
);

/** Its active timetable, else the one it finished today. */
const row = computed(() => {
  const rows = board.value?.timetables ?? [];
  return rows.find((timetable) => timetable.status === "active") ?? rows.find((timetable) => timetable.status === "done") ?? null;
});

useLiveStream(
  computed(() => (row.value ? `public/timetables/${row.value.id}/live` : null)),
  () => refresh(),
  { every: 60_000 }
);

function opened(timetable: Timetable) {
  navigateTo($localeRoute({ name: "timetable-id", params: { id: timetable.id } }));
}
</script>
