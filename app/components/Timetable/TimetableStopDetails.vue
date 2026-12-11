<template>
  <Popover v-model:open="open">
    <PopoverTrigger as-child>
      <button
        type="button"
        class="group flex w-fit max-w-full items-center gap-1 text-left transition-colors hover:text-highlight focus-visible:text-highlight focus-visible:outline-none motion-reduce:transition-none"
      >
        <span class="min-w-0 truncate" :class="hop ? 'text-sm leading-6' : 'font-headline text-lg leading-7 font-semibold'">{{ stop.name }}</span>
        <LucideChevronDown
          class="size-3.5 shrink-0 text-muted-foreground transition-transform group-hover:text-current group-focus-visible:text-current group-data-[state=open]:rotate-180 motion-reduce:transition-none"
          aria-hidden="true"
        />
      </button>
    </PopoverTrigger>

    <PopoverContent align="start" class="grid w-76 max-w-[calc(100vw-2rem)] gap-4">
      <div class="grid gap-1">
        <span class="hud-label text-muted-foreground">{{ kind }}</span>
        <p class="font-headline text-base leading-snug font-semibold break-words">{{ stop.name }}</p>
        <p v-if="carrierHere" class="flex items-center gap-1.5 text-xs font-medium text-highlight">
          <LucideRocket class="size-3.5" aria-hidden="true" />
          {{ $t("timetable.carrier-here") }}
        </p>
      </div>

      <dl class="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-4 gap-y-2 text-sm">
        <template v-if="role !== 'start'">
          <dt class="text-muted-foreground">{{ $t("timetable.time.arrival") }}</dt>
          <dd><TimetableTime v-bind="arrival" /></dd>
        </template>
        <template v-if="role !== 'end'">
          <dt class="text-muted-foreground">{{ $t("timetable.time.departure") }}</dt>
          <dd><TimetableTime v-bind="departure" /></dd>
        </template>
        <template v-if="role !== 'start'">
          <dt class="text-muted-foreground">{{ $t("timetable.details.jump") }}</dt>
          <dd class="hud-readout">{{ $tn(Math.round(stop.distance)) }} ly</dd>
        </template>
        <template v-if="role !== 'end'">
          <dt class="text-muted-foreground">{{ $t("timetable.details.to-go") }}</dt>
          <dd class="hud-readout">{{ $tn(Math.round(stop.distanceToDestination)) }} ly</dd>
        </template>
      </dl>

      <!-- What the system offers, and for the owner the fuel -->
      <ul v-if="facts.length" class="grid gap-1.5 text-sm">
        <li v-for="fact in facts" :key="fact.key" class="flex items-center gap-2">
          <component :is="fact.icon" class="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          {{ fact.label }}
        </li>
      </ul>
      <p v-if="stop.mustRestock" class="flex items-start gap-2 text-sm text-amber">
        <LucideFuel class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <span>{{ $t("timetable.restock-note", { amount: $tn(stop.restockAmount ?? 0) }) }}</span>
      </p>

      <Button v-if="editable" variant="secondary" size="sm" class="w-fit" @click="edit">
        <component :is="stop.layover ? LucidePen : LucideBed" />
        {{ $t(stop.layover ? "timetable.edit-layover" : "timetable.make-layover") }}
      </Button>
    </PopoverContent>
  </Popover>
</template>

<script lang="ts" setup>
import { LucideBed, LucideEye, LucideFuel, LucideGem, LucidePen, LucideSnowflake, LucideStore } from "@lucide/vue";
import type { Component } from "vue";

// A stop's name on the journey, opening what is known about the system: its times, how far,
// what it offers, and for the carrier's owner the fuel and making it a layover.
const props = defineProps<{
  timetable: Timetable;
  stop: TimetableStop;
  role: "start" | "end" | "layover" | "waypoint" | "hop";
  day: string | null;
  carrierHere: boolean;
}>();
const emit = defineEmits<{ edit: [stop: TimetableStop] }>();

const { $ts, $tn } = useI18n();
const open = ref(false);

const hop = computed(() => props.role === "hop");
const last = computed(() => props.timetable.stops.length - 1);
const editable = computed(
  () => props.timetable.canEdit && props.timetable.status === "active" && props.stop.position > 0 && props.stop.position < last.value && props.stop.position >= props.timetable.firstEditable
);

const kind = computed(() => {
  switch (props.role) {
    case "start":
      return $ts("timetable.details.start");
    case "end":
      return $ts("timetable.details.end");
    case "layover":
      return $ts("timetable.layover");
    case "waypoint":
      return $ts("timetable.waypoint");
    default:
      return $ts("timetable.details.hop", { jump: props.stop.position, count: last.value });
  }
});

const arrival = computed(() => stopTime(props.timetable, props.stop, "arrival", props.day));
const departure = computed(() => stopTime(props.timetable, props.stop, "departure", props.day));

const facts = computed(() => {
  const list: { key: string; icon: Component; label: string }[] = [];
  if (props.stop.icyRing) list.push({ key: "icy", icon: LucideSnowflake, label: $ts("timetable.icy-ring") });
  if (props.stop.pristine) list.push({ key: "pristine", icon: LucideGem, label: $ts("timetable.pristine") });
  if (props.stop.tritiumInMarket > 0) list.push({ key: "market", icon: LucideStore, label: $ts("timetable.tritium-market") });
  if (props.stop.fuelInTank !== undefined) list.push({ key: "tank", icon: LucideFuel, label: $ts("timetable.tank", { amount: $tn(props.stop.fuelInTank) }) });
  if (props.stop.sighted) list.push({ key: "sighted", icon: LucideEye, label: $ts("timetable.sighted") });
  return list;
});

function edit() {
  open.value = false;
  emit("edit", props.stop);
}
</script>
