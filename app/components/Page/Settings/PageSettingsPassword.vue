<template>
  <PageSettingsRow v-model:open="open" :label="$ts('password.title')">
    {{ $t("password.summary") }}
    <template v-if="!open" #action>
      <Button type="button" variant="outline" size="sm" :aria-expanded="open" @click="open = true">{{ $t("change") }}</Button>
    </template>
    <template #editor>
      <form class="grid max-w-md gap-4" novalidate @submit="onSubmit">
        <input type="email" name="username" autocomplete="username" :value="user.email" class="sr-only" tabindex="-1" aria-hidden="true" readonly />
        <DefaultLabeledInput :label="$ts('password.current')" name="oldPassword" v-slot="field">
          <Input type="password" autocomplete="current-password" v-bind="field" />
        </DefaultLabeledInput>
        <DefaultLabeledInput :label="$ts('password.new')" name="newPassword" v-slot="field">
          <Input type="password" autocomplete="new-password" v-bind="field" />
        </DefaultLabeledInput>
        <FormPasswordChecklist :password="form.values.newPassword" class="-mt-1" />
        <DefaultLabeledInput :label="$ts('password.repeat')" name="passwordRepeat" v-slot="field">
          <Input type="password" autocomplete="new-password" v-bind="field" />
        </DefaultLabeledInput>
        <DefaultLabeledInput v-if="user.hasTotp" :label="$ts('otp')" name="otp" v-slot="field">
          <Input autocomplete="one-time-code" spellcheck="false" autocapitalize="off" class="hud-readout tracking-[0.3em]" v-bind="field" />
        </DefaultLabeledInput>
        <HudAlert v-if="formError" variant="error">{{ formError }}</HudAlert>
        <div class="flex justify-end gap-2">
          <Button type="button" variant="ghost" @click="open = false">{{ $t("common.cancel") }}</Button>
          <Button type="submit" variant="primary" :disabled="busy">
            <LucideLoaderCircle v-if="busy" class="animate-spin" />
            {{ $t("password.submit") }}
          </Button>
        </div>
      </form>
    </template>
  </PageSettingsRow>
</template>

<script lang="ts" setup>
import { toast } from "vue-sonner";
import { z } from "zod";

const props = defineProps<{ user: User }>();

const { $api } = useNuxtApp();
const { $ts } = useI18n();
const { forgetSession } = useAuth();
const userApi = userRepository($api);
const { message } = useApiError();
const validators = useValidators();

const open = ref(false);
const busy = ref(false);
const formError = ref<string | null>(null);

const form = useForm({
  validationSchema: computed(() =>
    toTypedSchema(
      validators.matchingPasswords(
        {
          oldPassword: validators.required(),
          newPassword: validators.newPassword(),
          passwordRepeat: validators.required(),
          otp: props.user.hasTotp ? validators.required() : z.string().optional(),
        },
        "newPassword"
      )
    )
  ),
});

watch(open, (value) => {
  if (!value) return;
  formError.value = null;
  form.resetForm();
});

const onSubmit = form.handleSubmit(async ({ oldPassword, newPassword, otp }) => {
  busy.value = true;
  formError.value = null;
  try {
    await userApi.changePassword({ oldPassword, newPassword, otp: otp?.trim() || undefined });
    // The API revokes every session after a password change, this one included.
    toast.success($ts("password.changed"), { duration: 8000 });
    await forgetSession();
  } catch (error) {
    if (isApiError(error, ApiErrorCode.InvalidCredentials)) form.setFieldError("oldPassword", $ts("wrong-password"));
    else if (isApiError(error, ApiErrorCode.PasswordTooWeak)) form.setFieldError("newPassword", message(error));
    else if (isApiError(error, ApiErrorCode.WrongOtp, ApiErrorCode.OtpRequired, ApiErrorCode.InvalidOtp)) form.setFieldError("otp", message(error));
    else formError.value = message(error);
  } finally {
    busy.value = false;
  }
});
</script>
