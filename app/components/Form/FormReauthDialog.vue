<template>
  <Dialog :open="prompt.open.value" @update:open="(open) => !open && cancel()">
    <!-- Above other dialogs: the action that needs a fresh session may run from one. -->
    <DialogContent class="z-[60] max-w-md" overlay-class="z-[60]">
      <DialogHeader>
        <HudSectionLabel code="A2014">{{ $t("reauth.label") }}</HudSectionLabel>
        <DialogTitle>{{ $t("reauth.title") }}</DialogTitle>
        <DialogDescription>{{ $t("reauth.description") }}</DialogDescription>
      </DialogHeader>

      <form class="grid gap-4" @submit.prevent="submitPassword">
        <!-- Lets password managers match the account. -->
        <input type="email" name="email" autocomplete="username" :value="user?.email" class="sr-only" tabindex="-1" aria-hidden="true" readonly />
        <div v-if="!otpState" class="grid gap-2">
          <Label for="reauth-password">{{ $t("reauth.password") }}</Label>
          <Input id="reauth-password" v-model="password" type="password" autocomplete="current-password" required />
        </div>
        <div v-if="user?.hasTotp || otpState" class="grid gap-2">
          <Label for="reauth-otp">{{ $t("reauth.otp") }}</Label>
          <Input id="reauth-otp" v-model="otp" inputmode="numeric" autocomplete="one-time-code" class="hud-readout tracking-[0.3em]" :required="!!otpState" />
        </div>
        <p v-if="errorMessage" class="text-sm text-destructive" role="alert">{{ errorMessage }}</p>
        <Button type="submit" variant="primary" :disabled="busy">
          <LucideLoaderCircle v-if="busy" class="animate-spin" />
          {{ $t("reauth.confirm") }}
        </Button>
      </form>

      <div v-if="!otpState && (passkeySupported || user?.linkedDiscord)" class="grid gap-3">
        <div class="flex items-center gap-3 text-muted-foreground" aria-hidden="true">
          <div class="h-px flex-1 bg-border" />
          <span class="hud-label">{{ $t("reauth.or") }}</span>
          <div class="h-px flex-1 bg-border" />
        </div>
        <Button v-if="passkeySupported" type="button" variant="secondary" :disabled="busy" @click="submitPasskey">
          <LucideKeyRound />
          {{ $t("reauth.passkey") }}
        </Button>
        <Button v-if="user?.linkedDiscord" type="button" variant="outline" :disabled="busy" @click="useDiscord">
          <Icon name="rst:discord" />
          {{ $t("reauth.discord") }}
        </Button>
        <p v-if="user?.linkedDiscord" class="text-xs text-muted-foreground">{{ $t("reauth.discord-hint") }}</p>
      </div>
    </DialogContent>
  </Dialog>
</template>

<script lang="ts" setup>
import { browserSupportsWebAuthn } from "@simplewebauthn/browser";

// Global dialog answering useFreshAction(): a new login creates a fresh session.
const prompt = useReauthPrompt();
const auth = useAuth();
const route = useRoute();
const { message } = useApiError();

const user = computed(() => auth.user.value);
const password = ref("");
const otp = ref("");
const otpState = ref<string | null>(null);
const busy = ref(false);
const errorMessage = ref<string | null>(null);
const passkeySupported = browserSupportsWebAuthn();

watch(prompt.open, (open) => {
  if (open) {
    password.value = "";
    otp.value = "";
    otpState.value = null;
    errorMessage.value = null;
  }
});

async function attempt(action: () => Promise<unknown>) {
  busy.value = true;
  errorMessage.value = null;
  try {
    await action();
    prompt.settle(true);
  } catch (error) {
    const apiError = getApiError(error);
    if (apiError?.state && isApiError(error, ApiErrorCode.OtpRequired, ApiErrorCode.InvalidOtp, ApiErrorCode.WrongOtp)) {
      // Continue with the code step; a wrong code comes back with a new state.
      if (otpState.value || otp.value) errorMessage.value = message(error);
      otpState.value = apiError.state;
      otp.value = "";
    } else if (!(error instanceof Error && error.name === "NotAllowedError")) {
      // NotAllowedError = the passkey prompt was dismissed.
      errorMessage.value = message(error);
    }
  } finally {
    busy.value = false;
  }
}

function submitPassword() {
  const email = user.value?.email;
  if (!email) return;
  if (otpState.value) {
    const state = otpState.value;
    return attempt(() => auth.loginTotp(state, otp.value.trim()));
  }
  return attempt(() => auth.login({ email, password: password.value, otp: otp.value.trim() || undefined }));
}

function submitPasskey() {
  return attempt(() => auth.loginPasskey());
}

async function useDiscord() {
  // Leaves the page: the pending action is dropped and has to be repeated afterwards.
  prompt.settle(false);
  await auth.loginWithDiscord(route.fullPath);
}

function cancel() {
  if (!busy.value) prompt.settle(false);
}
</script>
