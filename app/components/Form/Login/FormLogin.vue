<template>
  <div class="grid gap-6">
    <!-- Step 1: email + password -->
    <template v-if="step === 'credentials'">
      <form class="grid gap-4" novalidate @submit="onSubmit">
        <DefaultLabeledInput :label="$ts('form-login.email')" name="email" v-slot="field">
          <Input type="email" autocomplete="username" inputmode="email" v-bind="field" />
        </DefaultLabeledInput>
        <DefaultLabeledInput :label="$ts('form-login.password')" name="password" v-slot="field">
          <Input type="password" autocomplete="current-password" v-bind="field" />
        </DefaultLabeledInput>
        <div class="-mt-2 flex justify-end">
          <i18n-link :to="{ name: 'forgot-password' }" class="text-xs text-highlight underline-offset-4 hover:underline">{{ $t("form-login.forgot-password") }}</i18n-link>
        </div>
        <HudAlert v-if="formError" variant="error">{{ formError }}</HudAlert>
        <Button type="submit" variant="primary" :disabled="busy">
          <LucideLoaderCircle v-if="busy === 'password'" class="animate-spin" />
          {{ $t("form-login.login") }}
        </Button>
      </form>

      <HudDivider>{{ $t("form-login.or") }}</HudDivider>

      <div class="grid gap-2" :class="passkeySupported && 'sm:grid-cols-2'">
        <Button v-if="passkeySupported" type="button" variant="secondary" :disabled="!!busy" @click="loginWithPasskey">
          <LucideLoaderCircle v-if="busy === 'passkey'" class="animate-spin" />
          <LucideKeyRound v-else />
          {{ $t("form-login.passkey") }}
        </Button>
        <Button type="button" variant="secondary" :disabled="!!busy" @click="loginWithDiscord">
          <LucideLoaderCircle v-if="busy === 'discord'" class="animate-spin" />
          <Icon v-else name="rst:discord" class="text-[#5865f2]" />
          {{ $t("form-login.discord") }}
        </Button>
      </div>
    </template>

    <!-- Step 2: second factor -->
    <form v-else-if="step === 'otp'" class="grid gap-4" novalidate @submit.prevent="submitOtp">
      <div class="space-y-2">
        <HudSectionLabel code="2FA">{{ $t("form-login.otp-label") }}</HudSectionLabel>
        <p class="text-sm text-muted-foreground">{{ $t("form-login.otp-description") }}</p>
      </div>
      <div class="grid gap-2">
        <Label for="login-otp">{{ $t("form-login.otp") }}</Label>
        <Input id="login-otp" ref="otpInput" v-model="otp" autocomplete="one-time-code" spellcheck="false" autocapitalize="off" class="hud-readout tracking-[0.3em]" />
        <p class="text-xs text-muted-foreground">{{ $t("form-login.otp-backup-hint") }}</p>
      </div>
      <HudAlert v-if="formError" variant="error">{{ formError }}</HudAlert>
      <Button type="submit" variant="primary" :disabled="!!busy || !otp.trim()">
        <LucideLoaderCircle v-if="busy" class="animate-spin" />
        {{ $t("form-login.verify") }}
      </Button>
      <Button type="button" variant="tertiary" @click="restart()">{{ $t("form-login.back") }}</Button>
    </form>

    <!-- Account exists but is not activated yet -->
    <div v-else class="grid gap-4">
      <HudAlert variant="warning" :title="$ts('form-login.inactive-title')">{{ $t("form-login.inactive-description") }}</HudAlert>
      <HudAlert v-if="resent" variant="success">{{ $t("form-login.inactive-resent") }}</HudAlert>
      <HudAlert v-if="formError" variant="error">{{ formError }}</HudAlert>
      <Button type="button" variant="secondary" :disabled="!!busy || resent || !activationState" @click="resendActivation">
        <LucideLoaderCircle v-if="busy" class="animate-spin" />
        <LucideMailPlus v-else />
        {{ $t("form-login.inactive-resend") }}
      </Button>
      <Button type="button" variant="tertiary" @click="restart()">{{ $t("form-login.back") }}</Button>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { browserSupportsWebAuthn } from "@simplewebauthn/browser";
import { toast } from "vue-sonner";
import { z } from "zod";

const route = useRoute();
const auth = useAuth();
const { message } = useApiError();
const { $api, $localeRoute, $ts } = useNuxtApp();
const validators = useValidators();
const userApi = userRepository($api);

const step = ref<"credentials" | "otp" | "inactive">("credentials");
const busy = ref<false | "password" | "otp" | "passkey" | "discord" | "resend">(false);
const formError = ref<string | null>(null);
const otp = ref("");
const otpState = ref<string | null>(null);
const otpInput = ref<{ $el?: HTMLInputElement } | null>(null);
const activationState = ref<string | null>(null);
const resent = ref(false);
const passkeySupported = browserSupportsWebAuthn();

const form = useForm({
  validationSchema: computed(() => toTypedSchema(z.object({ email: validators.email(), password: validators.required() }))),
});

const redirectTarget = () => safeRedirectTarget(route.query.redirect);

async function finish(user: User) {
  toast.success($ts("form-login.welcome", { name: user.cmdrName || user.nickname }));
  await navigateTo(redirectTarget() ?? $localeRoute({ name: "index" }), { replace: true });
}

function restart(error: string | null = null) {
  step.value = "credentials";
  otp.value = "";
  otpState.value = null;
  activationState.value = null;
  resent.value = false;
  formError.value = error;
}

const onSubmit = form.handleSubmit(async (values) => {
  busy.value = "password";
  formError.value = null;
  try {
    await finish(await auth.login(values));
  } catch (error) {
    const apiError = getApiError(error);
    if (isApiError(error, ApiErrorCode.OtpRequired) && apiError?.state) {
      otpState.value = apiError.state;
      step.value = "otp";
      await nextTick();
      otpInput.value?.$el?.focus();
    } else if (isApiError(error, ApiErrorCode.NotActivated) && apiError?.state) {
      activationState.value = apiError.state;
      step.value = "inactive";
    } else {
      formError.value = message(error);
    }
  } finally {
    busy.value = false;
  }
});

async function submitOtp() {
  if (!otpState.value) return restart();
  busy.value = "otp";
  formError.value = null;
  try {
    await finish(await auth.loginTotp(otpState.value, otp.value.trim()));
  } catch (error) {
    const apiError = getApiError(error);
    if (apiError?.state) {
      // Wrong code: the API hands out a new state for the next attempt.
      otpState.value = apiError.state;
      otp.value = "";
      formError.value = message(error);
    } else if (isApiError(error, ApiErrorCode.InvalidState)) {
      restart($ts("form-login.otp-expired"));
    } else {
      formError.value = message(error);
    }
  } finally {
    busy.value = false;
  }
}

async function resendActivation() {
  if (!activationState.value) return;
  busy.value = "resend";
  formError.value = null;
  try {
    await userApi.resendActivation(activationState.value);
    resent.value = true;
  } catch (error) {
    formError.value = message(error);
  } finally {
    busy.value = false;
  }
}

async function loginWithPasskey() {
  busy.value = "passkey";
  formError.value = null;
  try {
    await finish(await auth.loginPasskey());
  } catch (error) {
    // NotAllowedError: the browser prompt was dismissed or timed out.
    if (!(error instanceof Error && error.name === "NotAllowedError")) formError.value = message(error, "form-login.passkey-failed");
  } finally {
    busy.value = false;
  }
}

async function loginWithDiscord() {
  busy.value = "discord";
  formError.value = null;
  try {
    await auth.loginWithDiscord(redirectTarget() ?? undefined);
  } catch (error) {
    formError.value = message(error);
    busy.value = false;
  }
}
</script>
