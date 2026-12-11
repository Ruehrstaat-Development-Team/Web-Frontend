<template>
  <Dialog :open="open" @update:open="(value) => !busy && (open = value)">
    <DialogContent class="max-w-lg">
      <DialogHeader>
        <HudSectionLabel>{{ $t("timetable.layover") }}</HudSectionLabel>
        <DialogTitle>{{ stop?.name }}</DialogTitle>
        <DialogDescription>{{ $t("timetable.layover-dialog.description") }}</DialogDescription>
      </DialogHeader>

      <form class="grid gap-5" novalidate @submit.prevent="save">
        <div class="grid gap-1.5">
          <Label :for="`${id}-departure`">{{ $t("timetable.layover-dialog.departure") }}</Label>
          <Input :id="`${id}-departure`" v-model="departure" type="datetime-local" />
          <p class="text-xs text-muted-foreground">{{ $t("timetable.layover-dialog.departure-hint", { zone }) }}</p>
          <p v-if="arrives" class="text-xs text-muted-foreground">{{ $t("timetable.layover-dialog.arrives", { time: fullTime(arrives) }) }}</p>
          <p v-if="tooEarly" class="text-xs text-amber">{{ $t("timetable.layover-dialog.too-early") }}</p>
        </div>
        <div class="grid gap-1.5">
          <Label :for="`${id}-note`">{{ $t("timetable.layover-dialog.note") }}</Label>
          <Input :id="`${id}-note`" v-model="note" :maxlength="MAX_NOTICE_TEXT" :placeholder="$ts('timetable.layover-dialog.note-placeholder')" />
          <p class="text-xs text-muted-foreground">{{ $t("timetable.layover-dialog.note-hint") }}</p>
        </div>

        <DialogFooter class="gap-2 sm:justify-between">
          <Button v-if="stop?.layover" type="button" variant="outline" :disabled="busy" @click="remove">
            <LucideX />
            {{ $t("timetable.layover-dialog.remove") }}
          </Button>
          <span v-else />
          <div class="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="secondary" :disabled="busy" @click="open = false">{{ $t("common.cancel") }}</Button>
            <Button type="submit" variant="primary" :disabled="busy">{{ $t(stop?.layover ? "common.save" : "timetable.make-layover") }}</Button>
          </div>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>

<script lang="ts" setup>
import { toast } from "vue-sonner";

// Makes a stop a layover, where the carrier stays longer than one jump (overnight, say), with
// the time it goes on if known; or an ordinary stop again.
const props = defineProps<{ timetable: Timetable | null; stop: TimetableStop | null }>();
const emit = defineEmits<{ saved: [timetable: Timetable] }>();
const open = defineModel<boolean>("open", { required: true });

const { $api } = useNuxtApp();
const { $ts } = useI18n();
const { message } = useApiError();
const { fullTime } = useTimeFormat();
const timetableApi = timetableRepository($api);
const id = useId();

const busy = ref(false);
const departure = ref("");
const note = ref("");
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;

watch(open, (isOpen) => {
  if (!isOpen || !props.stop) return;
  departure.value = toLocalInput(props.stop.departAt);
  note.value = props.stop.note;
});

const arrives = computed(() => (props.stop ? (shownArrival(props.stop) ?? props.stop.planned.arrival) : null));
const tooEarly = computed(() => {
  const at = fromLocalInput(departure.value);
  return !!at && !!arrives.value && new Date(at).getTime() < new Date(arrives.value).getTime();
});

async function send(body: UpdateTimetableStopBody) {
  if (!props.timetable || !props.stop) return;
  busy.value = true;
  try {
    emit("saved", await timetableApi.updateStop(props.timetable.id, props.stop.position, body));
    open.value = false;
  } catch (error) {
    toast.error(message(error));
  } finally {
    busy.value = false;
  }
}

function save() {
  void send({ layover: true, departAt: fromLocalInput(departure.value), note: note.value.trim() });
}

function remove() {
  void send({ layover: false });
}
</script>
