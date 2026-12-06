<template>
  <div class="grid gap-6">
    <AuthHeading code="ACTIVATE" :label="$ts('label')" :title="$ts('title')" />

    <div v-if="status === 'pending'" class="flex items-center gap-4" role="status">
      <DefaultLoader :size="28" />
      <span class="text-sm text-muted-foreground">{{ $t("pending") }}</span>
    </div>

    <template v-else-if="status === 'activated' || status === 'already-active'">
      <HudAlert variant="success" :title="$ts(status === 'activated' ? 'success-title' : 'already-title')">{{ $t("success-description") }}</HudAlert>
      <i18n-link :to="{ name: 'login' }" :class="buttonVariants({ variant: 'primary' })">{{ $t("to-login") }}</i18n-link>
    </template>

    <template v-else>
      <HudAlert variant="error" :title="$ts('invalid-title')">{{ errorMessage }}</HudAlert>
      <p class="text-sm text-muted-foreground">{{ $t("invalid-hint") }}</p>
      <i18n-link :to="{ name: 'login' }" :class="buttonVariants({ variant: 'secondary' })">{{ $t("to-login") }}</i18n-link>
    </template>
  </div>
</template>

<script lang="ts" setup>
import { buttonVariants } from "@/components/ui/button";

// Target of the activation email: /{locale}/activate/{userId}#activation={secret}
definePageMeta({
  layout: "centered",
});

const route = useRoute();
const { $api } = useNuxtApp();
const { $ts } = useI18n();
const userApi = userRepository($api);
const { message } = useApiError();

useHead({ title: () => `${$ts("title")} | Ruehrstaat Squadron` });

const secret = consumeUrlFragment().get("activation");
const status = ref<"pending" | "activated" | "already-active" | "invalid">("pending");
const errorMessage = ref("");

onMounted(async () => {
  if (!secret) {
    errorMessage.value = $ts("missing-secret");
    status.value = "invalid";
    return;
  }
  try {
    await userApi.activate(String(route.params.id), secret);
    status.value = "activated";
  } catch (error) {
    if (isApiError(error, ApiErrorCode.AlreadyActivated)) {
      status.value = "already-active";
      return;
    }
    errorMessage.value = isApiError(error, ApiErrorCode.InvalidActivationToken, ApiErrorCode.Forbidden) ? $ts("expired") : message(error);
    status.value = "invalid";
  }
});
</script>
