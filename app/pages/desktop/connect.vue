<template>
  <div class="grid gap-6">
    <AuthHeading :label="$ts('label')" :title="$ts('title')" :description="$ts('description')" />

    <HudAlert v-if="!desktop.inApp.value" variant="warning" :title="$ts('not-in-app-title')">{{ $t("not-in-app") }}</HudAlert>

    <p v-else-if="!status && connection !== 'lost'" class="flex items-center gap-3 text-sm text-muted-foreground">
      <LucideLoaderCircle class="size-4 animate-spin" aria-hidden="true" />
      {{ $t("connecting") }}
    </p>

    <HudAlert v-else-if="!status" variant="error" :title="$ts('unreachable-title')">{{ $t("unreachable") }}</HudAlert>

    <template v-else-if="needsLink">
      <HudAlert v-if="linkedElsewhere" variant="warning">
        {{ $t("other-account", { linked: status.user?.cmdrName ?? "", current: user?.cmdrName ?? "" }) }}
      </HudAlert>

      <dl class="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
        <dt class="hud-label text-muted-foreground">{{ $t("device") }}</dt>
        <dd class="min-w-0 truncate font-medium">{{ status.deviceName }}</dd>
        <dt class="hud-label text-muted-foreground">{{ $t("account") }}</dt>
        <dd class="min-w-0 truncate font-medium">CMDR {{ user?.cmdrName }}</dd>
      </dl>

      <div class="grid gap-2 text-sm leading-relaxed text-muted-foreground">
        <p>{{ $t("may") }}</p>
        <p>{{ $t("may-not") }}</p>
      </div>

      <HudAlert v-if="error" variant="error">{{ error }}</HudAlert>
      <HudAlert v-else-if="expired" variant="warning">{{ $t("link-expired") }}</HudAlert>

      <div class="flex flex-wrap items-center gap-2">
        <Button type="button" variant="primary" :disabled="busy || waiting" @click="approve">
          <LucideLoaderCircle v-if="busy || waiting" class="animate-spin" aria-hidden="true" />
          {{ waiting ? $t("finishing") : $t("approve", { name: user?.cmdrName ?? "" }) }}
        </Button>
        <Button type="button" variant="ghost" :disabled="busy" @click="skip">{{ $t("not-now") }}</Button>
      </div>
    </template>
  </div>
</template>

<script lang="ts" setup>
// First page the desktop app opens. Links the app to the signed-in account (once), then moves
// on to the journal log. The bridge secret was already taken from the URL by the desktop plugin.
definePageMeta({
  layout: "centered",
  middleware: ["auth"],
});

const desktop = useDesktop();
const status = desktop.status;
const connection = desktop.connection;
const { user } = useAuth();
const { $api, $localeRoute } = useNuxtApp();
const { $ts } = useI18n();
const { message } = useApiError();
const fresh = useFreshAction();
const authApi = authRepository($api);

useHead({ title: () => `${$ts("title")} | Ruehrstaat Squadron` });

const busy = ref(false);
const waiting = ref(false);
const error = ref<string | null>(null);
const expired = computed(() => status.value?.linkError === "expired");

const linkedHere = computed(() => !!status.value?.linked && (!status.value.user || status.value.user.id === user.value?.id));
const linkedElsewhere = computed(() => !!status.value?.linked && !!status.value.user && status.value.user.id !== user.value?.id);
const needsLink = computed(() => !!status.value && !linkedHere.value);

function toJournal() {
  return navigateTo($localeRoute({ name: "desktop-journal" }), { replace: true });
}

onMounted(() => void desktop.ready());

// Already linked to this account, or the approval went through: carry on.
watch(linkedHere, (linked) => linked && toJournal(), { immediate: true });
watch(expired, (isExpired) => {
  if (isExpired) waiting.value = false;
});

async function approve() {
  busy.value = true;
  error.value = null;
  try {
    const link = await desktop.startLink();
    const approved = await fresh.run(() => authApi.approvePassiveLogin(link.token));
    if (approved === undefined) {
      await desktop.cancelLink().catch(() => {});
      return;
    }
    // The app asks the API every two seconds and reports the link through its status.
    waiting.value = true;
  } catch (err) {
    await desktop.cancelLink().catch(() => {});
    error.value = err instanceof DesktopBridgeError ? $ts("app-error") : message(err);
  } finally {
    busy.value = false;
  }
}

function skip() {
  void desktop.cancelLink().catch(() => {});
  return toJournal();
}
</script>
