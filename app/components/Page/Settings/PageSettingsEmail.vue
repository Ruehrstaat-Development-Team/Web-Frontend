<template>
  <PageSettingsRow v-model:open="open" :label="$ts('email.title')">
    <span class="hud-readout break-all text-foreground">{{ user.email }}</span>
    <template v-if="!open" #action>
      <Button type="button" variant="outline" size="sm" :aria-expanded="open" @click="open = true">{{ $t("change") }}</Button>
    </template>
    <template #editor>
      <div v-if="pendingEmail" class="grid max-w-md gap-4">
        <HudAlert variant="success" :title="$ts('email.sent-title')">{{ $t("email.sent-description", { email: pendingEmail }) }}</HudAlert>
        <div class="flex justify-end">
          <Button type="button" variant="outline" @click="open = false">{{ $t("common.close") }}</Button>
        </div>
      </div>
      <form v-else class="grid max-w-md gap-4" novalidate @submit="onSubmit">
        <DefaultLabeledInput :label="$ts('email.new')" name="newEmail" v-slot="field">
          <Input type="email" autocomplete="email" inputmode="email" v-bind="field" />
        </DefaultLabeledInput>
        <DefaultLabeledInput :label="$ts('email.password')" name="password" v-slot="field">
          <Input type="password" autocomplete="current-password" v-bind="field" />
        </DefaultLabeledInput>
        <DefaultLabeledInput v-if="user.hasTotp" :label="$ts('otp')" name="otp" v-slot="field">
          <Input autocomplete="one-time-code" spellcheck="false" autocapitalize="off" class="hud-readout tracking-[0.3em]" v-bind="field" />
        </DefaultLabeledInput>
        <HudAlert v-if="formError" variant="error">{{ formError }}</HudAlert>
        <div class="flex justify-end gap-2">
          <Button type="button" variant="ghost" @click="open = false">{{ $t("common.cancel") }}</Button>
          <Button type="submit" variant="primary" :disabled="busy">
            <LucideLoaderCircle v-if="busy" class="animate-spin" />
            {{ $t("email.submit") }}
          </Button>
        </div>
      </form>
    </template>
  </PageSettingsRow>
</template>

<script lang="ts" setup>
import { z } from "zod";

// The address only changes once the link sent to the new address is opened (pages/changeMail/[id]).
const props = defineProps<{ user: User }>();

const { $api } = useNuxtApp();
const { $ts } = useI18n();
const userApi = userRepository($api);
const { message } = useApiError();
const validators = useValidators();

const open = ref(false);
const busy = ref(false);
const formError = ref<string | null>(null);
const pendingEmail = ref<string | null>(null);

const form = useForm({
  validationSchema: computed(() =>
    toTypedSchema(
      z.object({
        newEmail: validators.email(),
        password: validators.required(),
        otp: props.user.hasTotp ? validators.required() : z.string().optional(),
      })
    )
  ),
});

watch(open, (value) => {
  if (!value) return;
  pendingEmail.value = null;
  formError.value = null;
  form.resetForm();
});

const onSubmit = form.handleSubmit(async ({ newEmail, password, otp }) => {
  busy.value = true;
  formError.value = null;
  pendingEmail.value = null;
  try {
    await userApi.requestEmailChange({ newEmail, password, otp: otp?.trim() || undefined });
    pendingEmail.value = newEmail;
    form.resetForm();
  } catch (error) {
    if (isApiError(error, ApiErrorCode.EmailDidNotChange, ApiErrorCode.EmailTaken, ApiErrorCode.InvalidEmail)) form.setFieldError("newEmail", message(error));
    else if (isApiError(error, ApiErrorCode.InvalidCredentials)) form.setFieldError("password", $ts("wrong-password"));
    else if (isApiError(error, ApiErrorCode.WrongOtp, ApiErrorCode.OtpRequired, ApiErrorCode.InvalidOtp)) form.setFieldError("otp", message(error));
    else formError.value = message(error);
  } finally {
    busy.value = false;
  }
});
</script>
