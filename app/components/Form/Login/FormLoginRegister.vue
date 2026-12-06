<template>
  <HudAlert v-if="closed" variant="warning" :title="$ts('form-register.closed-title')">{{ $t("form-register.closed-description") }}</HudAlert>

  <div v-else-if="registeredEmail" class="grid gap-4" role="status">
    <HudAlert variant="success" :title="$ts('form-register.success-title')">
      {{ $t("form-register.success-description", { email: registeredEmail }) }}
    </HudAlert>
    <p class="text-sm text-muted-foreground">{{ $t("form-register.success-hint") }}</p>
    <Button type="button" variant="secondary" @click="$emit('done')">{{ $t("form-register.to-login") }}</Button>
  </div>

  <form v-else class="grid gap-4" novalidate @submit="onSubmit">
    <div class="grid gap-4 sm:grid-cols-2">
      <DefaultLabeledInput :label="$ts('form-register.cmdr-name')" name="cmdrName" v-slot="field">
        <Input autocomplete="off" spellcheck="false" v-bind="field" />
      </DefaultLabeledInput>
      <DefaultLabeledInput :label="$ts('form-register.nickname')" name="nickname" v-slot="field">
        <Input autocomplete="nickname" v-bind="field" />
      </DefaultLabeledInput>
    </div>
    <DefaultLabeledInput :label="$ts('form-register.email')" name="email" v-slot="field">
      <Input type="email" autocomplete="email" inputmode="email" v-bind="field" />
    </DefaultLabeledInput>
    <DefaultLabeledInput :label="$ts('form-register.password')" name="password" v-slot="field">
      <Input type="password" autocomplete="new-password" v-bind="field" />
    </DefaultLabeledInput>
    <FormPasswordChecklist :password="form.values.password" class="-mt-1" />
    <DefaultLabeledInput :label="$ts('form-register.password-repeat')" name="passwordRepeat" v-slot="field">
      <Input type="password" autocomplete="new-password" v-bind="field" />
    </DefaultLabeledInput>
    <HudAlert v-if="formError" variant="error">{{ formError }}</HudAlert>
    <Button type="submit" variant="primary" :disabled="busy">
      <LucideLoaderCircle v-if="busy" class="animate-spin" />
      {{ $t("form-register.register") }}
    </Button>
  </form>
</template>

<script lang="ts" setup>
import { z } from "zod";

defineEmits<{ done: [] }>();

const { $api } = useNuxtApp();
const authApi = authRepository($api);
const { message } = useApiError();
const validators = useValidators();

const busy = ref(false);
const formError = ref<string | null>(null);
const registeredEmail = ref<string | null>(null);
const closed = ref(false);

const form = useForm({
  validationSchema: computed(() =>
    toTypedSchema(
      validators.matchingPasswords({
        cmdrName: validators.required(),
        nickname: validators.required(),
        email: validators.email(),
        password: validators.newPassword(),
        passwordRepeat: validators.required(),
      })
    )
  ),
});

const onSubmit = form.handleSubmit(async ({ passwordRepeat: _, ...body }) => {
  busy.value = true;
  formError.value = null;
  try {
    await authApi.register(body);
    registeredEmail.value = body.email;
  } catch (error) {
    if (isApiError(error, ApiErrorCode.RegistrationDisabled)) closed.value = true;
    else if (isApiError(error, ApiErrorCode.EmailTaken, ApiErrorCode.InvalidEmail)) form.setFieldError("email", message(error));
    else if (isApiError(error, ApiErrorCode.PasswordTooWeak)) form.setFieldError("password", message(error));
    else formError.value = message(error);
  } finally {
    busy.value = false;
  }
});
</script>
