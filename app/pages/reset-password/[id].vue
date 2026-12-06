<template>
  <div class="grid gap-6">
    <AuthHeading code="RESET" :label="$ts('label')" :title="$ts('title')" :description="status === 'form' ? $ts('description') : undefined" />

    <template v-if="status === 'done'">
      <HudAlert variant="success" :title="$ts('success-title')">{{ $t("success-description") }}</HudAlert>
      <i18n-link :to="{ name: 'login' }" :class="buttonVariants({ variant: 'primary' })">{{ $t("to-login") }}</i18n-link>
    </template>

    <template v-else-if="status === 'invalid'">
      <HudAlert variant="error" :title="$ts('invalid-title')">{{ $t("invalid-description") }}</HudAlert>
      <i18n-link :to="{ name: 'forgot-password' }" :class="buttonVariants({ variant: 'secondary' })">{{ $t("request-new") }}</i18n-link>
    </template>

    <form v-else class="grid gap-4" novalidate @submit="onSubmit">
      <!-- Lets password managers store the new password for the right account. -->
      <input type="text" name="username" autocomplete="username" class="sr-only" tabindex="-1" aria-hidden="true" />
      <DefaultLabeledInput :label="$ts('password')" name="password" v-slot="field">
        <Input type="password" autocomplete="new-password" v-bind="field" />
      </DefaultLabeledInput>
      <FormPasswordChecklist :password="form.values.password" class="-mt-1" />
      <DefaultLabeledInput :label="$ts('password-repeat')" name="passwordRepeat" v-slot="field">
        <Input type="password" autocomplete="new-password" v-bind="field" />
      </DefaultLabeledInput>
      <DefaultLabeledInput v-if="needsOtp" :label="$ts('otp')" name="otp" v-slot="field">
        <Input autocomplete="one-time-code" spellcheck="false" autocapitalize="off" class="hud-readout tracking-[0.3em]" v-bind="field" />
      </DefaultLabeledInput>
      <HudAlert v-if="formError" variant="error">{{ formError }}</HudAlert>
      <Button type="submit" variant="primary" :disabled="busy">
        <LucideLoaderCircle v-if="busy" class="animate-spin" />
        {{ $t("submit") }}
      </Button>
    </form>
  </div>
</template>

<script lang="ts" setup>
import { z } from "zod";
import { buttonVariants } from "@/components/ui/button";

// Target of the reset email: /{locale}/reset-password/{userId}#ret={secret}&totp={true|false}
definePageMeta({
  layout: "centered",
});

const route = useRoute();
const auth = useAuth();
const { $api } = useNuxtApp();
const { $ts } = useI18n();
const userApi = userRepository($api);
const { message } = useApiError();
const validators = useValidators();

useHead({ title: () => `${$ts("title")} | Ruehrstaat Squadron` });

const fragment = consumeUrlFragment();
const resetToken = fragment.get("ret");
const needsOtp = fragment.get("totp") === "true";

const status = ref<"form" | "done" | "invalid">(resetToken ? "form" : "invalid");
const busy = ref(false);
const formError = ref<string | null>(null);

const form = useForm({
  validationSchema: computed(() =>
    toTypedSchema(
      validators.matchingPasswords({
        password: validators.newPassword(),
        passwordRepeat: validators.required(),
        otp: needsOtp ? validators.required() : z.string().optional(),
      })
    )
  ),
});

const onSubmit = form.handleSubmit(async ({ password, otp }) => {
  if (!resetToken) return;
  busy.value = true;
  formError.value = null;
  try {
    await userApi.resetPassword(String(route.params.id), { resetToken, password, otp: otp?.trim() || undefined });
    status.value = "done";
    // The API signs out every session of the account, this browser included.
    if (auth.isLoggedIn.value) await auth.forgetSession();
  } catch (error) {
    if (isApiError(error, ApiErrorCode.InvalidResetToken, ApiErrorCode.ResetNotRequested, ApiErrorCode.Forbidden)) status.value = "invalid";
    else if (isApiError(error, ApiErrorCode.WrongOtp, ApiErrorCode.InvalidOtp, ApiErrorCode.OtpRequired)) form.setFieldError("otp", message(error));
    else if (isApiError(error, ApiErrorCode.PasswordTooWeak)) form.setFieldError("password", message(error));
    else formError.value = message(error);
  } finally {
    busy.value = false;
  }
});
</script>
