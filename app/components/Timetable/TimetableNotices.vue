<template>
  <section v-if="timetable.notices.length || canPost" class="grid gap-3" :aria-label="$ts('timetable.notices')">
    <!-- What delays the carrier, as a railway posts it -->
    <ul v-if="timetable.notices.length" class="grid border border-warning/50 bg-warning/8">
      <li v-for="notice in timetable.notices" :key="notice.id" class="flex items-start gap-3 border-warning/30 px-4 py-3 not-first:border-t">
        <component :is="NOTICE_ICONS[notice.code] ?? NOTICE_FALLBACK_ICON" class="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
        <div class="grid min-w-0 flex-1 gap-0.5">
          <p class="text-sm font-semibold break-words text-warning">{{ noticeLine(notice) }}</p>
          <p class="text-xs text-muted-foreground">
            <template v-if="notice.position > 0 && timetable.stops[notice.position]">{{ $t("timetable.notice.from", { system: timetable.stops[notice.position]!.name }) }} · </template>
            {{ relativeTime(notice.createdAt) }}
          </p>
        </div>
        <Button
          v-if="timetable.canEdit"
          variant="ghost"
          size="icon"
          class="-my-1 size-8 shrink-0 text-muted-foreground"
          :disabled="busy"
          :aria-label="$ts('timetable.notice.clear')"
          @click="clear(notice)"
        >
          <LucideX />
        </Button>
      </li>
    </ul>

    <!-- The owner's own notices: presets in every language, or their own text -->
    <form v-if="canPost && adding" class="grid gap-3 border border-border p-4" @submit.prevent="post">
      <div class="grid gap-3 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)]">
        <div class="grid gap-1.5">
          <Label :for="`${id}-code`">{{ $t("timetable.notice.reason") }}</Label>
          <Select v-model="code">
            <SelectTrigger :id="`${id}-code`" class="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem v-for="option in OWNER_NOTICES" :key="option" :value="option">{{ $t(`timetable.notice.preset.${option}`) }}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div v-if="code === 'other'" class="grid gap-1.5">
          <Label :for="`${id}-text`">{{ $t("timetable.notice.text") }}</Label>
          <Input :id="`${id}-text`" v-model="text" :maxlength="MAX_NOTICE_TEXT" required />
        </div>
        <p v-else class="self-end pb-2 text-sm text-muted-foreground">{{ $t(`timetable.notice.${code}`) }}</p>
      </div>
      <p class="text-xs text-muted-foreground">{{ $t("timetable.notice.public-hint") }}</p>
      <div class="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="secondary" :disabled="busy" @click="adding = false">{{ $t("common.cancel") }}</Button>
        <Button type="submit" variant="primary" :disabled="busy || (code === 'other' && !text.trim())">{{ $t("timetable.notice.post") }}</Button>
      </div>
    </form>
    <Button v-else-if="canPost" variant="secondary" size="sm" class="w-fit" @click="adding = true">
      <LucideMegaphone />
      {{ $t("timetable.notice.add") }}
    </Button>
  </section>
</template>

<script lang="ts" setup>
import { toast } from "vue-sonner";

// The timetable's notices: delays the journal shows (busy servers, cancelled or late jumps,
// detours) and what the carrier's owner posts. The owner clears them.
const props = defineProps<{ timetable: Timetable }>();
const emit = defineEmits<{ changed: [timetable: Timetable] }>();

const { $api } = useNuxtApp();
const { $ts } = useI18n();
const { message } = useApiError();
const { relativeTime } = useTimeFormat();
const timetableApi = timetableRepository($api);
const id = useId();

const busy = ref(false);
const adding = ref(false);
const code = ref<TimetableOwnerNotice>("waiting-cargo");
const text = ref("");

const canPost = computed(() => props.timetable.canEdit && props.timetable.status === "active" && !props.timetable.done);

async function run(action: () => Promise<Timetable>) {
  busy.value = true;
  try {
    emit("changed", await action());
    return true;
  } catch (error) {
    toast.error(message(error));
    return false;
  } finally {
    busy.value = false;
  }
}

async function post() {
  const body: AddTimetableNoticeBody = { code: code.value };
  if (code.value === "other") body.text = text.value.trim();
  if (await run(() => timetableApi.addNotice(props.timetable.id, body))) {
    adding.value = false;
    text.value = "";
  }
}

/** "Delay: high server load, …" for the causes the journal shows; the owner's as written. */
function noticeLine(notice: TimetableNotice) {
  const text = noticeText(notice, $ts);
  return isDelayNotice(notice.code) ? `${$ts("timetable.notice.delay-prefix")} ${text}` : text;
}

function clear(notice: TimetableNotice) {
  void run(() => timetableApi.clearNotice(props.timetable.id, notice.id));
}
</script>
