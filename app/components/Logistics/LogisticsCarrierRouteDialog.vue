<template>
  <Dialog :open="open" @update:open="(value) => !busy && (open = value)">
    <DialogContent class="max-w-md">
      <DialogHeader>
        <HudSectionLabel>{{ $t("logistics-carrier.route.label") }}</HudSectionLabel>
        <DialogTitle>{{ $t("logistics-carrier.route.title", { name: carrier?.name ?? "" }) }}</DialogTitle>
        <DialogDescription>{{ $t("logistics-carrier.route.description") }}</DialogDescription>
      </DialogHeader>

      <form class="grid gap-5" novalidate @submit.prevent="save">
        <div v-if="pending && !routes.length" class="grid gap-2" aria-hidden="true">
          <Skeleton class="h-16 rounded-none" />
          <Skeleton class="h-16 rounded-none" />
        </div>
        <div v-else role="radiogroup" :aria-label="$ts('logistics-carrier.route.label')" class="grid max-h-80 gap-2 overflow-y-auto">
          <label
            v-for="route in routes"
            :key="route.id"
            class="flex cursor-pointer items-start gap-3 border p-3 text-sm"
            :class="chosen === route.id ? 'border-primary bg-primary/10' : 'border-border'"
          >
            <input v-model="chosen" type="radio" :value="route.id" class="mt-0.5 size-4 shrink-0 accent-primary" />
            <span class="grid min-w-0 gap-0.5">
              <span class="font-medium">{{ route.from }} → {{ route.to }}</span>
              <span class="text-xs text-muted-foreground"> {{ $tc("timetable.section.jumps", route.jumps) }} · {{ $tn(Math.round(route.distance)) }} ly · {{ boardStatus(route).text }} </span>
              <span v-if="route.name !== `${route.from} → ${route.to}`" class="truncate text-xs text-muted-foreground">{{ route.name }}</span>
            </span>
          </label>
          <p v-if="!routes.length" class="text-sm text-muted-foreground">{{ $t("logistics-carrier.route.none-yet", { name: carrier?.name ?? "" }) }}</p>
          <label class="flex cursor-pointer items-start gap-3 border p-3 text-sm" :class="chosen === '' ? 'border-primary bg-primary/10' : 'border-border'">
            <input v-model="chosen" type="radio" value="" class="mt-0.5 size-4 shrink-0 accent-primary" />
            <span>{{ $t("logistics-carrier.route.unlinked") }}</span>
          </label>
        </div>

        <HudAlert v-if="formError" variant="error">{{ formError }}</HudAlert>
        <DialogFooter class="gap-2">
          <Button type="button" variant="ghost" :disabled="busy" @click="open = false">{{ $t("common.cancel") }}</Button>
          <Button type="submit" variant="primary" :disabled="busy || pending">
            <LucideLoaderCircle v-if="busy" class="animate-spin" />
            {{ $t("common.save") }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>

<script lang="ts" setup>
// Which of its timetables a carrier follows for the operation: the operation shows that route
// while it is underway. Its active and recently finished timetables are offered, and the one
// linked now whatever became of it.
const props = defineProps<{ operationId: string; carrier: OperationCarrier | null }>();
const emit = defineEmits<{ saved: [operation: LogisticsOperation] }>();
const open = defineModel<boolean>("open", { required: true });

const { $api } = useNuxtApp();
const logisticsApi = logisticsRepository($api);
const timetableApi = timetableRepository($api);
const { message } = useApiError();
const { boardStatus } = useTimetableText();

const chosen = ref("");
const busy = ref(false);
const pending = ref(false);
const formError = ref<string | null>(null);
const board = ref<TimetableSummary[]>([]);

const routes = computed(() => {
  const linked = props.carrier?.route?.id;
  return board.value.filter((route) => route.status === "active" || route.status === "done" || route.id === linked);
});

watch(open, async (isOpen) => {
  if (!isOpen || !props.carrier) return;
  const carrier = props.carrier;
  chosen.value = carrier.route?.id ?? "";
  formError.value = null;
  board.value = carrier.route ? [carrier.route] : [];
  pending.value = true;
  try {
    board.value = (await timetableApi.board({ carrier: carrier.id, all: true })).timetables;
  } catch (error) {
    formError.value = message(error);
  } finally {
    pending.value = false;
  }
});

async function save() {
  const carrier = props.carrier;
  if (!carrier) return;
  busy.value = true;
  formError.value = null;
  try {
    const saved = await logisticsApi.linkRoute(props.operationId, carrier.id, chosen.value || null);
    open.value = false;
    emit("saved", saved);
  } catch (error) {
    formError.value = message(error);
  } finally {
    busy.value = false;
  }
}
</script>
