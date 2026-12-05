<template>
  <form @submit="onSubmit">
    <DefaultLabeledInput :label="$ts('form-login.email')" name="email" v-slot="componentField">
      <Input type="email" :placeholder="$t('form-login.email')" v-bind="componentField" />
    </DefaultLabeledInput>
    <DefaultLabeledInput :label="$ts('form-login.password')" name="password" v-slot="componentField">
      <Input type="password" :placeholder="$t('form-login.password')" v-bind="componentField" />
    </DefaultLabeledInput>
    <div class="flex flex-row justify-end mt-3 gap-2">
      <Button type="button" class="bg-[#5865f2] hover:bg-[#4650c0]" @click="loginWithDiscord()"><Icon name="rst:discord" />{{ $t("form-login.login-with-discord") }}</Button>
      <Button variant="primary" type="submit">{{ $t("form-login.login") }}</Button>
    </div>
  </form>
</template>

<script lang="ts" setup>
// Interim adaptation to the new auth layer; the full login flow (OTP step, activation,
// passkeys) is rebuilt in the login page rework.
import { toast } from "vue-sonner";
import { z } from "zod";

const route = useRoute();
const { login, loginWithDiscord: startDiscordLogin } = useAuth();
const { toastError } = useApiError();
const { $localeRoute } = useNuxtApp();

const formSchema = toTypedSchema(
  z.object({
    email: z.string().email(),
    password: z.string().min(1),
  })
);

const form = useForm({
  validationSchema: formSchema,
});

const onSubmit = form.handleSubmit(async (values) => {
  try {
    await login(values);
    toast.success("Login success");
    await navigateTo(safeRedirectTarget(route.query.redirect) ?? $localeRoute({ name: "index" }), { replace: true });
  } catch (error) {
    toastError(error);
  }
});

const loginWithDiscord = async () => {
  try {
    await startDiscordLogin(safeRedirectTarget(route.query.redirect) ?? undefined);
  } catch (error) {
    toastError(error);
  }
};
</script>
