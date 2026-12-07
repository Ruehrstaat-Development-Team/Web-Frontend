<template>
  <Dialog :open="open" @update:open="(value) => !busy && (open = value)">
    <DialogContent class="max-w-xl">
      <DialogHeader>
        <HudSectionLabel>{{ $t("colonisation.count.label") }}</HudSectionLabel>
        <DialogTitle>{{ $t("colonisation.count.title") }}</DialogTitle>
        <DialogDescription>{{ $t("colonisation.count.description", { name: carrier?.name ?? "" }) }}</DialogDescription>
      </DialogHeader>

      <div v-if="loading" class="grid gap-2" aria-hidden="true">
        <Skeleton v-for="n in 4" :key="n" class="h-9 rounded-none" />
      </div>
      <form v-else class="grid gap-5" novalidate @submit.prevent="save">
        <p v-if="prefilled" class="text-xs text-muted-foreground">{{ $t("colonisation.count.prefilled") }}</p>
        <ColonisationAmounts v-model="rows" id-prefix="cargo-count" />

        <label class="flex items-start gap-3 text-sm">
          <input v-model="tritiumReserve" type="checkbox" class="mt-0.5 size-4 shrink-0 accent-primary" />
          <span class="grid gap-0.5">
            <span>{{ $t("colonisation.count.reserve") }}</span>
            <span class="text-xs text-muted-foreground">{{ $t("colonisation.count.reserve-hint") }}</span>
          </span>
        </label>

        <label class="flex items-start gap-3 text-sm">
          <input v-model="wholeHold" type="checkbox" class="mt-0.5 size-4 shrink-0 accent-primary" />
          <span class="grid gap-0.5">
            <span>{{ $t("colonisation.count.whole-hold") }}</span>
            <span class="text-xs text-muted-foreground">{{ $t("colonisation.count.whole-hold-hint") }}</span>
          </span>
        </label>

        <HudAlert v-if="formError" variant="error">{{ formError }}</HudAlert>
        <DialogFooter class="gap-2">
          <Button type="button" variant="ghost" :disabled="busy" @click="open = false">{{ $t("common.cancel") }}</Button>
          <Button type="submit" variant="primary" :disabled="busy">
            <LucideLoaderCircle v-if="busy" class="animate-spin" />
            {{ $t("colonisation.count.save") }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>

<script lang="ts" setup>
import { toast } from "vue-sonner";

// The owner (or an admin) enters what a carrier holds. Trades and transfers reported by the
// desktop apps change these numbers afterwards.
const props = defineProps<{ carrier: { id: string; name: string } | null }>();
const emit = defineEmits<{ saved: [cargo: CarrierCargo] }>();
const open = defineModel<boolean>("open", { required: true });

const { $api } = useNuxtApp();
const { $ts } = useI18n();
const colonisationApi = colonisationRepository($api);
const carrierApi = carrierRepository($api);
const { message } = useApiError();

const rows = ref<CommodityAmount[]>([]);
const wholeHold = ref(true);
const tritiumReserve = ref(false);
const prefilled = ref(false);
const loading = ref(false);
const busy = ref(false);
const formError = ref<string | null>(null);

/** The last count with what changed since; without one, what the market lists for sale. */
async function prefill(id: string): Promise<CommodityAmount[]> {
  const cargo = await colonisationApi.getCarrierCargo(id);
  tritiumReserve.value = cargo.tritiumReserve;
  const held = cargo.items.filter((item) => item.count > 0).map((item) => ({ commodity: item.commodity, amount: item.count }));
  if (held.length || cargo.countedAt) return held;
  const carrier = await carrierApi.getPublicCarrier(id);
  return (carrier.market?.orders ?? []).filter((order) => order.stock > 0).map((order) => ({ commodity: order.commodity, amount: order.stock }));
}

watch(open, async (isOpen) => {
  if (!isOpen || !props.carrier) return;
  rows.value = [];
  wholeHold.value = true;
  tritiumReserve.value = false;
  formError.value = null;
  loading.value = true;
  try {
    rows.value = await prefill(props.carrier.id);
  } catch (error) {
    formError.value = message(error);
  } finally {
    prefilled.value = rows.value.length > 0;
    loading.value = false;
  }
});

async function save() {
  const carrier = props.carrier;
  if (!carrier) return;
  if (!rows.value.every((row) => validAmount(row.amount))) {
    formError.value = $ts("colonisation.whole-tonnes");
    return;
  }
  busy.value = true;
  formError.value = null;
  try {
    const items = rows.value.map((row) => ({ commodity: row.commodity, count: row.amount }));
    const cargo = await colonisationApi.countCarrierCargo(carrier.id, { items, wholeHold: wholeHold.value, tritiumReserve: tritiumReserve.value });
    open.value = false;
    toast.success($ts("colonisation.count.saved", { name: carrier.name }));
    emit("saved", cargo);
  } catch (error) {
    formError.value = message(error);
  } finally {
    busy.value = false;
  }
}
</script>
