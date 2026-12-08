<template>
  <PageSettingsRow :label="$ts('sessions.approve-title')">
    {{ $t("sessions.desktop-description") }}
    <template #action>
      <i18n-link :to="{ name: 'link-device' }" :class="buttonVariants({ variant: 'outline', size: 'sm' })">
        <LucideMonitorUp />
        {{ $t("sessions.link-device") }}
      </i18n-link>
    </template>
  </PageSettingsRow>

  <PageSettingsRow v-model:open="managing" :label="$ts('sessions.desktop-apps')">
    <span v-if="devicesError" class="text-destructive">{{ devicesError }}</span>
    <span v-else-if="devices === null">{{ $t("sessions.desktop-apps-loading") }}</span>
    <span v-else-if="devices.length" class="text-foreground">{{ list.format(devices.map(deviceName)) }}</span>
    <span v-else>{{ $t("sessions.desktop-apps-none") }}</span>
    <template v-if="!managing && devices?.length" #action>
      <Button type="button" variant="outline" size="sm" :aria-expanded="managing" @click="managing = true">{{ $t("sessions.manage") }}</Button>
    </template>
    <template #editor>
      <ul class="grid max-w-xl gap-2">
        <li v-for="device in devices" :key="device.id" class="flex flex-wrap items-center justify-between gap-3 border border-border bg-card px-4 py-3">
          <div class="min-w-0 flex-1 basis-48">
            <p class="truncate text-sm font-medium">{{ deviceName(device) }}</p>
            <p class="text-xs text-muted-foreground">
              {{ $t("sessions.desktop-app-meta", { linked: date(device.createdAt), used: device.lastUsedAt ? date(device.lastUsedAt) : "–" }) }}
            </p>
          </div>
          <div class="flex gap-2">
            <template v-if="revoking === device.id">
              <Button type="button" variant="ghost" size="sm" :disabled="busy" @click="revoking = null">{{ $t("common.cancel") }}</Button>
              <Button type="button" variant="destructive" size="sm" :disabled="busy" @click="revoke(device.id)">
                <LucideLoaderCircle v-if="busy" class="animate-spin" />
                {{ $t("sessions.desktop-app-revoke-confirm") }}
              </Button>
            </template>
            <Button v-else type="button" variant="outline" size="sm" @click="revoking = device.id">
              <LucideUnlink />
              {{ $t("sessions.desktop-app-revoke") }}
            </Button>
          </div>
        </li>
      </ul>
      <div class="flex max-w-xl justify-end">
        <Button type="button" variant="outline" @click="managing = false">{{ $t("common.close") }}</Button>
      </div>
    </template>
  </PageSettingsRow>

  <PageSettingsRow :label="$ts('sessions.logout-all')">
    {{ $t("sessions.description") }}
    <template #action>
      <template v-if="confirming">
        <Button type="button" variant="ghost" size="sm" @click="confirming = false">{{ $t("common.cancel") }}</Button>
        <Button type="button" variant="destructive" size="sm" :disabled="busy" @click="logoutEverywhere">
          <LucideLoaderCircle v-if="busy" class="animate-spin" />
          {{ $t("sessions.logout-all-confirm") }}
        </Button>
      </template>
      <Button v-else type="button" variant="outline" size="sm" class="border-destructive/50 text-destructive hover:bg-destructive/10 hover:text-destructive" @click="confirming = true">
        <LucideLogOut />
        {{ $t("sessions.logout-all-short") }}
      </Button>
    </template>
  </PageSettingsRow>
  <p v-if="error" class="px-6 pb-3 text-sm text-destructive" role="alert">{{ error }}</p>
</template>

<script lang="ts" setup>
// Several rows, no single root: the page's `user` prop isn't needed here.
defineOptions({ inheritAttrs: false });
import { toast } from "vue-sonner";
import { buttonVariants } from "@/components/ui/button";

const { $ts, $getLocale } = useI18n();
const { logoutAll } = useAuth();
const { message } = useApiError();
const { $api } = useNuxtApp();
const authApi = authRepository($api);

const busy = ref(false);
const confirming = ref(false);
const error = ref<string | null>(null);

// Desktop apps linked to the account: each holds its own long-lived sign-in.
const devices = ref<DesktopDevice[] | null>(null);
const devicesError = ref<string | null>(null);
const revoking = ref<string | null>(null);
const managing = ref(false);

const list = computed(() => new Intl.ListFormat($getLocale(), { style: "short", type: "unit" }));
const deviceName = (device: DesktopDevice) => device.deviceName || $ts("sessions.desktop-app-unnamed");

watch(managing, (value) => {
  if (!value) revoking.value = null;
});

const dateFormat = computed(() => new Intl.DateTimeFormat($getLocale(), { dateStyle: "medium" }));
const date = (value: string) => dateFormat.value.format(new Date(value));

async function loadDevices() {
  try {
    devices.value = await authApi.listDesktopDevices();
    devicesError.value = null;
  } catch (err) {
    devicesError.value = message(err);
  }
}

onMounted(loadDevices);

async function revoke(id: string) {
  busy.value = true;
  error.value = null;
  try {
    await authApi.revokeDesktopDevice(id);
    devices.value = devices.value?.filter((device) => device.id !== id) ?? null;
    revoking.value = null;
    if (!devices.value?.length) managing.value = false;
    toast.success($ts("sessions.desktop-app-revoked"));
  } catch (err) {
    error.value = message(err);
  } finally {
    busy.value = false;
  }
}

async function logoutEverywhere() {
  busy.value = true;
  error.value = null;
  try {
    await logoutAll();
    toast.success($ts("sessions.logged-out-all"));
  } catch (err) {
    error.value = message(err);
    busy.value = false;
  }
}
</script>
