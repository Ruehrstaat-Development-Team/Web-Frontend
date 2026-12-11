<template>
  <Dialog :open="open" @update:open="(value) => !busy && (open = value)">
    <DialogContent class="max-w-md">
      <DialogHeader>
        <HudSectionLabel>{{ $t("logistics-carrier.space.label") }}</HudSectionLabel>
        <DialogTitle>{{ $t("logistics-carrier.space.title", { name: carrier?.name ?? "" }) }}</DialogTitle>
        <DialogDescription>{{ $t("logistics-carrier.space.description") }}</DialogDescription>
      </DialogHeader>

      <form class="grid gap-5" novalidate @submit.prevent="save">
        <div role="radiogroup" :aria-label="$ts('logistics-carrier.space.label')" class="grid gap-2">
          <label class="flex cursor-pointer items-start gap-3 border p-3 text-sm" :class="mode === 'game' ? 'border-primary bg-primary/10' : 'border-border'">
            <input v-model="mode" type="radio" value="game" class="mt-0.5 size-4 shrink-0 accent-primary" />
            <span class="grid gap-0.5">
              <span>{{ $t("logistics-carrier.space.follow") }}</span>
              <span class="text-xs text-muted-foreground">{{ followHint }}</span>
            </span>
          </label>
          <label class="flex cursor-pointer items-start gap-3 border p-3 text-sm" :class="mode === 'limit' ? 'border-primary bg-primary/10' : 'border-border'">
            <input v-model="mode" type="radio" value="limit" class="mt-0.5 size-4 shrink-0 accent-primary" />
            <span class="grid gap-0.5">
              <span>{{ $t("logistics-carrier.space.limit") }}</span>
              <span class="text-xs text-muted-foreground">{{ $t("logistics-carrier.space.limit-hint") }}</span>
            </span>
          </label>
        </div>

        <div v-if="mode === 'limit'" class="grid gap-2">
          <Label for="carrier-space">{{ $t("logistics-carrier.space.input") }}</Label>
          <div class="relative">
            <Input id="carrier-space" v-model.number="limit" type="number" inputmode="numeric" min="0" step="1" class="hud-readout pr-7 text-right" :aria-invalid="!!formError || undefined" />
            <span class="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-xs text-muted-foreground">t</span>
          </div>
          <p class="text-xs text-muted-foreground">{{ $t("logistics-carrier.space.hint", { cargo: $tn(carrier?.cargo ?? 0) }) }}</p>
        </div>

        <HudAlert v-if="formError" variant="error">{{ formError }}</HudAlert>
        <DialogFooter class="gap-2">
          <Button type="button" variant="ghost" :disabled="busy" @click="open = false">{{ $t("common.cancel") }}</Button>
          <Button type="submit" variant="primary" :disabled="busy">
            <LucideLoaderCircle v-if="busy" class="animate-spin" />
            {{ $t("common.save") }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>

<script lang="ts" setup>
// How much of its hold a carrier gives the operation. By default it follows the game: the free
// space carrier management showed, moved by every trade and transfer since. The owner may set
// a limit, e.g. to keep space for the tritium of the trip.
const props = defineProps<{ operationId: string; carrier: OperationCarrier | null }>();
const emit = defineEmits<{ saved: [operation: LogisticsOperation] }>();
const open = defineModel<boolean>("open", { required: true });

const { $api } = useNuxtApp();
const { $ts } = useI18n();
const logisticsApi = logisticsRepository($api);
const { message } = useApiError();
const { relativeTime } = useTimeFormat();

const mode = ref<"game" | "limit">("game");
const limit = ref<number | "">("");
const busy = ref(false);
const formError = ref<string | null>(null);

const followHint = computed(() => {
  const carrier = props.carrier;
  if (!carrier?.spaceSeenAt) return $ts("logistics-carrier.space.follow-unknown");
  return $ts("logistics-carrier.space.follow-hint", { time: relativeTime(carrier.spaceSeenAt) });
});

watch(open, (isOpen) => {
  if (!isOpen) return;
  mode.value = props.carrier?.spaceCap === null || props.carrier?.spaceCap === undefined ? "game" : "limit";
  limit.value = props.carrier?.spaceCap ?? props.carrier?.space ?? "";
  formError.value = null;
});

async function save() {
  const carrier = props.carrier;
  if (!carrier) return;
  if (mode.value === "limit" && !validAmount(limit.value)) {
    formError.value = $ts("logistics.whole-tonnes");
    return;
  }
  busy.value = true;
  formError.value = null;
  try {
    const saved = await logisticsApi.limitCarrierSpace(props.operationId, carrier.id, mode.value === "game" ? null : (limit.value as number));
    open.value = false;
    emit("saved", saved);
  } catch (error) {
    formError.value = message(error);
  } finally {
    busy.value = false;
  }
}
</script>
