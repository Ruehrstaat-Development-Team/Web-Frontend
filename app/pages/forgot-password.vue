<template>
  <div class="grid gap-6">
    <AuthHeading code="RECOVER" :label="$ts('label')" :title="$ts('title')" :description="sentTo ? undefined : $ts('description')" />

    <div v-if="sentTo" class="grid gap-4">
      <HudAlert variant="success" :title="$ts('sent-title')">{{ $t("sent-description", { email: sentTo }) }}</HudAlert>
      <p class="text-sm text-muted-foreground">{{ $t("sent-hint") }}</p>
      <i18n-link :to="{ name: 'login' }" :class="buttonVariants({ variant: 'secondary' })">{{ $t("back-to-login") }}</i18n-link>
    </div>

    <form v-else class="grid gap-4" novalidate @submit="onSubmit">
      <DefaultLabeledInput :label="$ts('email')" name="email" v-slot="field">
        <Input type="email" autocomplete="username" inputmode="email" v-bind="field" />
      </DefaultLabeledInput>
      <HudAlert v-if="formError" variant="error">{{ formError }}</HudAlert>
      <Button type="submit" variant="primary" :disabled="busy">
        <LucideLoaderCircle v-if="busy" class="animate-spin" />
        {{ $t("submit") }}
      </Button>
      <i18n-link :to="{ name: 'login' }" :class="buttonVariants({ variant: 'tertiary' })">{{ $t("back-to-login") }}</i18n-link>
    </form>
  </div>
</template>

<script lang="ts" setup>
import { z } from "zod";
import { buttonVariants } from "@/components/ui/button";

definePageMeta({
  layout: "centered",
});

const { $api } = useNuxtApp();
const { $ts } = useI18n();
const userApi = userRepository($api);
const { message } = useApiError();
const validators = useValidators();

useHead({ title: () => `${$ts("title")} | Ruehrstaat Squadron` });

const busy = ref(false);
const formError = ref<string | null>(null);
const sentTo = ref<string | null>(null);

const form = useForm({
  validationSchema: computed(() => toTypedSchema(z.object({ email: validators.email() }))),
});

// The API answers the same way whether or not the address has an account.
const onSubmit = form.handleSubmit(async ({ email }) => {
  busy.value = true;
  formError.value = null;
  try {
    await userApi.requestPasswordReset(email);
    sentTo.value = email;
  } catch (error) {
    formError.value = message(error);
  } finally {
    busy.value = false;
  }
});
</script>
