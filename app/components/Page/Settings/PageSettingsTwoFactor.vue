<template>
  <HudPanel :title="$ts('totp.title')" :icon="LucideSmartphone" :rail="!user.hasTotp">
    <template #actions>
      <Badge :variant="user.hasTotp ? 'success' : user.isTotpJustActive ? 'warning' : 'outline'">
        {{ $t(user.hasTotp ? "totp.status-on" : user.isTotpJustActive ? "totp.status-pending" : "totp.status-off") }}
      </Badge>
    </template>

    <div class="grid gap-4">
      <!-- Backup codes: shown exactly once, right after setup is confirmed -->
      <template v-if="backupCodes">
        <HudAlert variant="warning" :title="$ts('totp.codes-title')">{{ $t("totp.codes-description") }}</HudAlert>
        <ol class="hud-readout grid grid-cols-2 gap-x-6 gap-y-1.5 bg-muted px-5 py-4 text-sm tracking-wider" :aria-label="$ts('totp.codes-title')">
          <li v-for="code in backupCodes" :key="code" class="select-all">{{ code }}</li>
        </ol>
        <div class="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" size="sm" @click="copyCodes"><LucideCopy /> {{ $t("totp.copy") }}</Button>
          <Button type="button" variant="outline" size="sm" @click="downloadCodes"><LucideDownload /> {{ $t("totp.download") }}</Button>
          <Button type="button" variant="primary" size="sm" @click="backupCodes = null">{{ $t("totp.codes-saved") }}</Button>
        </div>
      </template>

      <!-- Setup: scan the QR code, then confirm with a first code -->
      <template v-else-if="setupUrl">
        <p class="text-sm text-muted-foreground">{{ $t("totp.setup-description") }}</p>
        <div class="flex flex-col gap-4 sm:flex-row sm:items-center">
          <img v-if="qrDataUrl" :src="qrDataUrl" :alt="$ts('totp.qr-alt')" width="176" height="176" class="size-44 shrink-0 bg-white p-2" />
          <div class="min-w-0 space-y-1.5">
            <p class="hud-label text-muted-foreground">{{ $t("totp.manual") }}</p>
            <p class="hud-readout break-all text-sm select-all">{{ formattedSecret }}</p>
          </div>
        </div>
        <form class="grid gap-2" novalidate @submit.prevent="verify">
          <Label for="totp-verify">{{ $t("totp.verify-label") }}</Label>
          <div class="flex gap-2">
            <Input id="totp-verify" v-model="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" class="hud-readout tracking-[0.3em]" />
            <Button type="submit" variant="primary" :disabled="!!busy || code.trim().length < 6">
              <LucideLoaderCircle v-if="busy === 'verify'" class="animate-spin" />
              {{ $t("totp.verify") }}
            </Button>
          </div>
        </form>
      </template>

      <!-- Active -->
      <template v-else-if="user.hasTotp">
        <p class="text-sm text-muted-foreground">{{ $t("totp.on-description") }}</p>
        <form v-if="disabling" class="grid gap-2" novalidate @submit.prevent="disable">
          <Label for="totp-disable">{{ $t("totp.disable-label") }}</Label>
          <div class="flex gap-2">
            <Input id="totp-disable" v-model="code" autocomplete="one-time-code" spellcheck="false" autocapitalize="off" class="hud-readout tracking-[0.3em]" />
            <Button type="submit" variant="destructive" :disabled="!!busy || !code.trim()">
              <LucideLoaderCircle v-if="busy === 'disable'" class="animate-spin" />
              {{ $t("totp.disable") }}
            </Button>
          </div>
          <Button type="button" variant="tertiary" size="sm" class="justify-self-start" @click="cancelDisable">{{ $t("common.cancel") }}</Button>
        </form>
        <div v-else class="flex justify-end">
          <Button type="button" variant="outline" @click="disabling = true">{{ $t("totp.disable") }}</Button>
        </div>
      </template>

      <!-- Setup was started earlier but never confirmed -->
      <template v-else-if="user.isTotpJustActive">
        <HudAlert variant="warning">{{ $t("totp.pending-description") }}</HudAlert>
        <div class="flex justify-end">
          <Button type="button" variant="primary" :disabled="!!busy" @click="resumeSetup">
            <LucideLoaderCircle v-if="busy === 'setup'" class="animate-spin" />
            {{ $t("totp.resume") }}
          </Button>
        </div>
      </template>

      <!-- Off -->
      <template v-else>
        <p class="text-sm text-muted-foreground">{{ $t("totp.off-description") }}</p>
        <div class="flex justify-end">
          <Button type="button" variant="primary" :disabled="!!busy" @click="startSetup">
            <LucideLoaderCircle v-if="busy === 'setup'" class="animate-spin" />
            {{ $t("totp.setup") }}
          </Button>
        </div>
      </template>

      <HudAlert v-if="error" variant="error">{{ error }}</HudAlert>
    </div>
  </HudPanel>
</template>

<script lang="ts" setup>
import { LucideSmartphone } from "@lucide/vue";
import QRCode from "qrcode";
import { toast } from "vue-sonner";

// All TOTP endpoints need a recent login: useFreshAction asks for one when the API says so.
defineProps<{ user: User }>();

const { $api } = useNuxtApp();
const { $ts } = useI18n();
const { reloadUser } = useAuth();
const { run } = useFreshAction();
const userApi = userRepository($api);
const { message } = useApiError();

const busy = ref<false | "setup" | "verify" | "disable">(false);
const error = ref<string | null>(null);
const code = ref("");
const setupUrl = ref<string | null>(null);
const qrDataUrl = ref<string | null>(null);
const backupCodes = ref<string[] | null>(null);
const disabling = ref(false);

const formattedSecret = computed(() => {
  if (!setupUrl.value) return "";
  const secret = new URL(setupUrl.value).searchParams.get("secret") ?? "";
  return secret.match(/.{1,4}/g)?.join(" ") ?? secret;
});

watch(setupUrl, async (url) => {
  qrDataUrl.value = url ? await QRCode.toDataURL(url, { margin: 1, width: 352, errorCorrectionLevel: "M", color: { dark: "#0c0e12", light: "#ffffff" } }) : null;
});

async function act(kind: NonNullable<typeof busy.value>, action: () => Promise<void>) {
  busy.value = kind;
  error.value = null;
  try {
    await action();
  } catch (err) {
    error.value = message(err);
  } finally {
    busy.value = false;
  }
}

const resumeSetup = () =>
  act("setup", async () => {
    const result = await run(() => userApi.getTotpSetupUrl());
    if (result) setupUrl.value = result.url;
  });

const startSetup = () =>
  act("setup", async () => {
    try {
      const result = await run(() => userApi.beginTotp());
      if (!result) return;
      setupUrl.value = result.url;
      await reloadUser();
    } catch (err) {
      // Started in another tab meanwhile: continue that setup.
      if (!isApiError(err, ApiErrorCode.OtpAlreadySet)) throw err;
      await reloadUser();
      const result = await run(() => userApi.getTotpSetupUrl());
      if (result) setupUrl.value = result.url;
    }
  });

const verify = () =>
  act("verify", async () => {
    const result = await run(() => userApi.verifyTotp(code.value.trim()));
    if (!result) return;
    backupCodes.value = result.codes;
    setupUrl.value = null;
    code.value = "";
    await reloadUser();
    toast.success($ts("totp.enabled"));
  });

const disable = () =>
  act("disable", async () => {
    const result = await run(() => userApi.disableTotp(code.value.trim()));
    if (result === undefined) return;
    cancelDisable();
    await reloadUser();
    toast.success($ts("totp.disabled"));
  });

function cancelDisable() {
  disabling.value = false;
  code.value = "";
  error.value = null;
}

async function copyCodes() {
  await navigator.clipboard.writeText(backupCodes.value?.join("\n") ?? "");
  toast.success($ts("totp.copied"));
}

function downloadCodes() {
  const blob = new Blob([`Ruehrstaat Squadron backup codes\n\n${backupCodes.value?.join("\n") ?? ""}\n`], { type: "text/plain" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "ruehrstaat-backup-codes.txt";
  link.click();
  URL.revokeObjectURL(link.href);
}
</script>
