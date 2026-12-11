<template>
  <HudPanel :title="$tc('logistics-routes.title', Math.max(routed.length, 1))" :icon="LucideTrainTrack">
    <ul v-if="routed.length" class="grid gap-3">
      <li v-for="carrier in routed" :key="carrier.id" class="grid gap-3 border border-border p-3">
        <div class="flex items-baseline justify-between gap-3">
          <p class="min-w-0 truncate text-sm">
            <span class="font-medium">{{ carrier.name }}</span>
            <span class="hud-readout ml-2 text-xs text-muted-foreground">{{ carrier.callsign }}</span>
          </p>
          <i18n-link :to="{ name: 'timetable-id', params: { id: carrier.route.id } }" class="flex shrink-0 items-center gap-1 text-xs font-medium text-highlight hover:underline">
            {{ $t("timetable.card.open") }}
            <LucideArrowRight class="size-3.5" aria-hidden="true" />
          </i18n-link>
        </div>
        <TimetableGlance :row="carrier.route" />
      </li>
    </ul>
    <p v-else class="text-sm text-muted-foreground">{{ $t("logistics-routes.none") }}</p>
  </HudPanel>
</template>

<script lang="ts" setup>
import { LucideTrainTrack } from "@lucide/vue";

// The trip while the operation is underway: each carrier's linked timetable at a glance, the
// way the departures board shows it.
const props = defineProps<{ operation: LogisticsOperation }>();

const routed = computed(() => props.operation.carriers.filter((carrier): carrier is OperationCarrier & { route: TimetableSummary } => !!carrier.route));
</script>
