<template>
  <div class="grid gap-3">
    <ul v-if="rows.length" class="max-h-80 divide-y divide-border overflow-y-auto border-y border-border">
      <li
        v-for="(row, index) in rows"
        :key="row.commodity"
        class="grid items-center gap-3 py-1.5"
        :class="allowFill ? 'grid-cols-[minmax(0,1fr)_7.5rem_auto_2.25rem]' : 'grid-cols-[minmax(0,1fr)_7.5rem_2.25rem]'"
      >
        <label :for="`${idPrefix}-${row.commodity}`" class="min-w-0 truncate text-sm">{{ name(row.commodity) }}</label>
        <p v-if="row.fill" class="text-right text-xs text-highlight">{{ $t("logistics.fill") }}</p>
        <div v-else class="relative">
          <Input
            :id="`${idPrefix}-${row.commodity}`"
            v-model.number="row.amount"
            type="number"
            inputmode="numeric"
            min="0"
            step="1"
            class="hud-readout pr-7 text-right"
            :aria-invalid="!validAmount(row.amount) || undefined"
          />
          <span class="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-xs text-muted-foreground">t</span>
        </div>
        <Button v-if="allowFill" type="button" size="sm" :variant="row.fill ? 'primary' : 'secondary'" :aria-pressed="!!row.fill" :title="$ts('logistics.fill-hint')" @click="row.fill = !row.fill">
          {{ $t("logistics.fill-short") }}
        </Button>
        <Button type="button" variant="ghost" size="icon" :aria-label="$ts('logistics.count.remove', { name: name(row.commodity) })" @click="rows.splice(index, 1)">
          <LucideX />
        </Button>
      </li>
    </ul>
    <p v-else class="text-sm text-muted-foreground">{{ $t("logistics.count.empty") }}</p>

    <!-- Picker: type to find a commodity, pick it to add a row. -->
    <div class="relative">
      <LucideSearch class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <Input
        v-model="search"
        type="search"
        class="pl-9"
        role="combobox"
        :aria-expanded="matches.length > 0"
        :aria-controls="`${idPrefix}-matches`"
        :placeholder="$ts('logistics.count.search')"
        :aria-label="$ts('logistics.count.search')"
        autocomplete="off"
        @keydown.enter.prevent="matches[0] && add(matches[0].symbol)"
      />
      <ul v-if="matches.length" :id="`${idPrefix}-matches`" role="listbox" class="absolute inset-x-0 top-full z-10 mt-1 max-h-60 overflow-y-auto border border-border bg-popover shadow-lg">
        <li v-for="match in matches" :key="match.symbol" role="option" :aria-selected="false">
          <button
            type="button"
            class="flex w-full items-baseline justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
            @click="add(match.symbol)"
          >
            <span class="truncate">{{ match.name }}</span>
            <span class="shrink-0 text-xs text-muted-foreground">{{ $t(commodityCategoryKey(match.category)) }}</span>
          </button>
        </li>
      </ul>
    </div>
  </div>
</template>

<script lang="ts" setup>
// A list of commodities with a tonnage each, and a search to add more. Used for counting a
// carrier's hold and for an operation's targets, where a row may be "as much as possible".
const rows = defineModel<CommodityAmount[]>({ required: true });
const props = defineProps<{ idPrefix: string; allowFill?: boolean }>();

const { list, name } = useCommodities();
const { $getLocale } = useI18n();
const search = ref("");

/** Trade commodities, plus any other kind once typed in full (rares can sit in a carrier too). */
const matches = computed(() => {
  const query = search.value.trim().toLowerCase();
  if (!query) return [];
  const taken = new Set(rows.value.map((row) => row.commodity));
  return list.value
    .filter((commodity) => !taken.has(commodity.symbol) && (commodity.kind === "trade" || commodity.name.toLowerCase() === query))
    .filter((commodity) => commodity.name.toLowerCase().includes(query) || commodity.symbol.includes(query))
    .sort((a, b) => Number(!a.name.toLowerCase().startsWith(query)) - Number(!b.name.toLowerCase().startsWith(query)) || a.name.localeCompare(b.name, $getLocale()))
    .slice(0, 8);
});

function add(symbol: string) {
  rows.value.push({ commodity: symbol, amount: 0, fill: false });
  search.value = "";
  nextTick(() => document.getElementById(`${props.idPrefix}-${symbol}`)?.focus());
}
</script>
