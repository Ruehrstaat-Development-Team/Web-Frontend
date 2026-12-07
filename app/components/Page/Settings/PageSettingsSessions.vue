<template>
  <HudPanel :title="$ts('sessions.title')" :icon="LucideMonitorSmartphone">
    <div class="grid gap-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <p class="min-w-0 flex-1 basis-56 text-sm text-muted-foreground">{{ $t("sessions.desktop-description") }}</p>
        <i18n-link :to="{ name: 'link-device' }" :class="buttonVariants({ variant: 'outline' })">
          <LucideMonitorUp />
          {{ $t("sessions.link-device") }}
        </i18n-link>
      </div>
      <HudDivider />
      <section class="grid gap-3" aria-labelledby="settings-desktop-apps">
        <h3 id="settings-desktop-apps" class="text-sm font-medium">{{ $t("sessions.desktop-apps") }}</h3>
        <p v-if="devices === null && !devicesError" class="text-sm text-muted-foreground">{{ $t("sessions.desktop-apps-loading") }}</p>
        <HudAlert v-else-if="devicesError" variant="error">{{ devicesError }}</HudAlert>
        <p v-else-if="devices?.length === 0" class="text-sm text-muted-foreground">{{ $t("sessions.desktop-apps-empty") }}</p>
        <ul v-else class="grid gap-2">
          <li v-for="device in devices" :key="device.id" class="flex flex-wrap items-center justify-between gap-3 border border-border px-4 py-3">
            <div class="min-w-0 flex-1 basis-48">
              <p class="truncate text-sm font-medium">{{ device.deviceName || $t("sessions.desktop-app-unnamed") }}</p>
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
      </section>
      <HudDivider />
      <div class="flex flex-wrap items-center justify-between gap-3">
        <p class="min-w-0 flex-1 basis-56 text-sm text-muted-foreground">{{ $t("sessions.description") }}</p>
        <div class="flex gap-2">
          <template v-if="confirming">
            <Button type="button" variant="ghost" @click="confirming = false">{{ $t("common.cancel") }}</Button>
            <Button type="button" variant="destructive" :disabled="busy" @click="logoutEverywhere">
              <LucideLoaderCircle v-if="busy" class="animate-spin" />
              {{ $t("sessions.logout-all-confirm") }}
            </Button>
          </template>
          <Button v-else type="button" variant="outline" class="border-destructive/50 text-destructive hover:bg-destructive/10 hover:text-destructive" @click="confirming = true">
            <LucideLogOut />
            {{ $t("sessions.logout-all") }}
          </Button>
        </div>
      </div>
      <HudAlert v-if="error" variant="error">{{ error }}</HudAlert>
    </div>
  </HudPanel>
</template>

<script lang="ts" setup>
import { LucideMonitorSmartphone } from "@lucide/vue";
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
