<template>
  <li class="py-3">
    <button
      type="button"
      class="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 text-left @3xl/main:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_7.5rem_1.25rem]"
      :aria-expanded="open"
      :disabled="!hasHoldings"
      @click="open = !open"
    >
      <span class="min-w-0">
        <span class="block truncate text-sm font-medium">{{ target.name }}</span>
        <span v-if="target.fill" class="block truncate text-xs text-highlight">{{ $t("logistics.fill") }}</span>
        <span v-else-if="target.category" class="block truncate text-xs text-muted-foreground">{{ $t(commodityCategoryKey(target.category)) }}</span>
      </span>

      <span class="order-last col-span-2 grid gap-1.5 @3xl/main:order-none @3xl/main:col-span-1">
        <LogisticsBar :required="target.required" :delivered="target.delivered" :on-carriers="target.onCarriers" :in-ships="target.inShips" :name="target.name" />
        <span class="hud-readout flex flex-wrap gap-x-3 text-xs text-muted-foreground">
          <span class="flex items-center gap-1.5">
            <LogisticsSwatch v-if="target.delivered > 0" layer="delivered" class="size-2" />
            <span
              ><span class="text-foreground">{{ $tn(target.delivered) }}</span> / {{ $tn(target.required) }} t</span
            >
          </span>
          <span v-if="target.onCarriers" class="flex items-center gap-1.5"> <LogisticsSwatch layer="carriers" class="size-2" />+{{ $tn(target.onCarriers) }} t {{ $t("logistics.on-carriers") }} </span>
          <span v-if="target.inShips" class="flex items-center gap-1.5"><LogisticsSwatch layer="ships" class="size-2" />+{{ $tn(target.inShips) }} t {{ $t("logistics.in-ships") }}</span>
          <span v-if="surplus > 0" class="text-success">{{ $t("logistics.surplus", { count: $tn(surplus) }) }}</span>
        </span>
      </span>

      <span class="text-right">
        <template v-if="loading">
          <span v-if="target.toBuy > 0" class="hud-readout block text-base font-semibold text-highlight">{{ $tn(target.toBuy) }} t</span>
          <span v-else-if="target.fill && sharedRoom" class="block text-xs text-muted-foreground">{{ $t("logistics.room-shared") }}</span>
          <span v-else class="flex items-center justify-end gap-1 text-sm text-success"
            ><LucideCheck class="size-4" aria-hidden="true" />{{ $t(target.fill ? "logistics.full" : "logistics.covered") }}</span
          >
          <span class="hidden text-xs text-muted-foreground @3xl/main:block">{{ target.toBuy > 0 ? $t(target.fill ? "logistics.room-left" : "logistics.headline.to-buy") : "" }}</span>
        </template>
        <template v-else>
          <span class="hud-readout block text-base font-semibold" :class="aboard > 0 ? 'text-highlight' : 'text-success'">{{ $tn(aboard) }} t</span>
          <span class="hidden text-xs text-muted-foreground @3xl/main:block">{{ $t("logistics.headline.on-board") }}</span>
        </template>
      </span>

      <LucideChevronDown v-if="hasHoldings" class="hidden size-4 text-muted-foreground transition-transform @3xl/main:block" :class="open && 'rotate-180'" aria-hidden="true" />
    </button>

    <div v-if="open && hasHoldings" class="mt-3 grid gap-4 border-l-2 border-primary/40 pl-4 text-sm sm:grid-cols-2 @3xl/main:ml-[14rem]">
      <div v-if="target.carriers.length" class="grid gap-1">
        <h4 class="hud-label flex items-center gap-2 text-muted-foreground"><LogisticsSwatch layer="carriers" class="size-2" />{{ $t("logistics.on-carriers") }}</h4>
        <p v-for="holding in target.carriers" :key="holding.id" class="flex justify-between gap-4">
          <span class="truncate">{{ holding.name }}</span>
          <span class="hud-readout">{{ $tn(holding.count) }} t</span>
        </p>
      </div>
      <div v-if="target.ships.length" class="grid gap-1">
        <h4 class="hud-label flex items-center gap-2 text-muted-foreground"><LogisticsSwatch layer="ships" class="size-2" />{{ $t("logistics.in-ships") }}</h4>
        <p v-for="holding in target.ships" :key="holding.id" class="flex justify-between gap-4">
          <span class="truncate">CMDR {{ holding.name }}</span>
          <span class="hud-readout">{{ $tn(holding.count) }} t</span>
        </p>
      </div>
    </div>
  </li>
</template>

<script lang="ts" setup>
// One commodity of an operation. While loading the right column says what is still to buy;
// afterwards what is still on board, as the cargo moves on to the destination.
const props = defineProps<{
  target: OperationTarget;
  /** The operation still takes cargo on (planning or loading). */
  loading: boolean;
  /** Several "as much as possible" commodities share the carriers' room, shown once in the totals. */
  sharedRoom?: boolean;
}>();

const open = ref(false);
const hasHoldings = computed(() => props.target.carriers.length > 0 || props.target.ships.length > 0);
const aboard = computed(() => props.target.onCarriers + props.target.inShips);
const surplus = computed(() => (props.target.fill ? 0 : props.target.delivered + aboard.value - props.target.required));
</script>
