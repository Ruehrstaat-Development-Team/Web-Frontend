<template>
  <Dialog :open="open" @update:open="(value) => !busy && (open = value)">
    <DialogContent class="max-w-md">
      <DialogHeader>
        <HudSectionLabel>{{ $t("logistics-carrier.space.label") }}</HudSectionLabel>
        <DialogTitle>{{ $t("logistics-carrier.space.title", { name: carrier?.name ?? "" }) }}</DialogTitle>
        <DialogDescription>{{ $t("logistics-carrier.space.description") }}</DialogDescription>
      </DialogHeader>

      <form class="grid gap-5" novalidate @submit.prevent="save">
        <div class="grid gap-2">
          <Label for="carrier-space">{{ $t("logistics-carrier.space.input") }}</Label>
          <div class="relative">
            <Input id="carrier-space" v-model.number="space" type="number" inputmode="numeric" min="0" step="1" class="hud-readout pr-7 text-right" :aria-invalid="!!formError || undefined" />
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
// How much of its hold a carrier gives the operation, e.g. everything but the tritium for the
// trip. "As much as possible" targets fill up to it.
const props = defineProps<{ operationId: string; carrier: OperationCarrier | null }>();
const emit = defineEmits<{ saved: [operation: LogisticsOperation] }>();
const open = defineModel<boolean>("open", { required: true });

const { $api } = useNuxtApp();
const { $ts } = useI18n();
const logisticsApi = logisticsRepository($api);
const { message } = useApiError();

const space = ref<number | "">("");
const busy = ref(false);
const formError = ref<string | null>(null);

watch(open, (isOpen) => {
  if (!isOpen) return;
  space.value = props.carrier?.space ?? "";
  formError.value = null;
});

async function save() {
  const carrier = props.carrier;
  if (!carrier) return;
  if (!validAmount(space.value)) {
    formError.value = $ts("logistics.whole-tonnes");
    return;
  }
  busy.value = true;
  formError.value = null;
  try {
    const saved = await logisticsApi.addCarrier(props.operationId, carrier.id, space.value as number);
    open.value = false;
    emit("saved", saved);
  } catch (error) {
    formError.value = message(error);
  } finally {
    busy.value = false;
  }
}
</script>
