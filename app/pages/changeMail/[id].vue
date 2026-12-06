<template>
  <div class="grid gap-6">
    <AuthHeading code="EMAIL" :label="$ts('label')" :title="$ts('title')" />

    <div v-if="status === 'pending'" class="flex items-center gap-4" role="status">
      <DefaultLoader :size="28" />
      <span class="text-sm text-muted-foreground">{{ $t("pending") }}</span>
    </div>

    <template v-else-if="status === 'changed'">
      <HudAlert variant="success" :title="$ts('success-title')">{{ $t("success-description") }}</HudAlert>
      <i18n-link :to="{ name: isLoggedIn ? 'settings' : 'login' }" :class="buttonVariants({ variant: 'primary' })">
        {{ isLoggedIn ? $t("to-settings") : $t("to-login") }}
      </i18n-link>
    </template>

    <template v-else>
      <HudAlert variant="error" :title="$ts('invalid-title')">{{ errorMessage }}</HudAlert>
      <p class="text-sm text-muted-foreground">{{ $t("invalid-hint") }}</p>
      <i18n-link :to="{ name: isLoggedIn ? 'settings' : 'login' }" :class="buttonVariants({ variant: 'secondary' })">
        {{ isLoggedIn ? $t("to-settings") : $t("to-login") }}
      </i18n-link>
    </template>
  </div>
</template>

<script lang="ts" setup>
import { buttonVariants } from "@/components/ui/button";

// Target of the confirmation email sent to the new address: /{locale}/changeMail/{userId}#ect={secret}
definePageMeta({
  layout: "centered",
});

const route = useRoute();
const { isLoggedIn, ready, reloadUser } = useAuth();
const { $api } = useNuxtApp();
const { $ts } = useI18n();
const userApi = userRepository($api);
const { message } = useApiError();

useHead({ title: () => `${$ts("title")} | Ruehrstaat Squadron` });

const secret = consumeUrlFragment().get("ect");
const status = ref<"pending" | "changed" | "invalid">("pending");
const errorMessage = ref("");

onMounted(async () => {
  if (!secret) {
    errorMessage.value = $ts("missing-secret");
    status.value = "invalid";
    return;
  }
  try {
    await userApi.confirmEmailChange(String(route.params.id), secret);
    status.value = "changed";
    await ready();
    if (isLoggedIn.value) await reloadUser().catch(() => undefined);
  } catch (error) {
    errorMessage.value = isApiError(error, ApiErrorCode.InvalidEmailChangeToken, ApiErrorCode.EmailChangeNotRequested, ApiErrorCode.Forbidden)
      ? $ts("expired")
      : message(error);
    status.value = "invalid";
  }
});
</script>
