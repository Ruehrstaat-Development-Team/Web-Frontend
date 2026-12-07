<template>
  <div class="grid gap-6">
    <AuthHeading code="DEVICE" :label="$ts('label')" :title="$ts('title')" :description="approved ? undefined : $ts('code-description')" />

    <template v-if="approved">
      <HudAlert variant="success" :title="$ts('approved-title')">{{ $t("approved-description") }}</HudAlert>
      <i18n-link :to="{ name: 'index' }" :class="buttonVariants({ variant: 'secondary' })">{{ $t("to-home") }}</i18n-link>
    </template>

    <form v-else class="grid gap-4" novalidate @submit.prevent="approve(digits)">
      <div class="grid gap-2">
        <Label for="device-code">{{ $t("code") }}</Label>
        <Input id="device-code" v-model="code" inputmode="numeric" autocomplete="off" maxlength="7" placeholder="000 000" class="hud-readout h-14 text-center text-2xl tracking-[0.5em]" />
      </div>
      <HudAlert v-if="error" variant="error">{{ error }}</HudAlert>
      <Button type="submit" variant="primary" :disabled="busy || digits.length !== 6">
        <LucideLoaderCircle v-if="busy" class="animate-spin" />
        {{ $t("approve") }}
      </Button>
    </form>
  </div>
</template>

<script lang="ts" setup>
import { buttonVariants } from "@/components/ui/button";

// Approves a sign-in started on another device with the 6-digit code it shows ("quick login").
// Needs this browser's session. The desktop app links itself on /desktop/connect instead: a link
// carrying a ready-made token could be sent to anyone, who would then approve someone else's app.
definePageMeta({
  layout: "centered",
  middleware: ["auth"],
});

const { $api } = useNuxtApp();
const { $ts } = useI18n();
const authApi = authRepository($api);
const { message } = useApiError();

useHead({ title: () => `${$ts("title")} | Ruehrstaat Squadron` });

const code = ref("");
// The app may show the code grouped ("123 456"): only the digits count.
const digits = computed(() => code.value.replace(/\D/g, ""));
const busy = ref(false);
const error = ref<string | null>(null);
const approved = ref(false);

async function approve(token: string) {
  busy.value = true;
  error.value = null;
  try {
    await authApi.approveQuickLogin(token);
    approved.value = true;
  } catch (err) {
    error.value = isRateLimited(err) ? message(err) : $ts("code-invalid");
    code.value = "";
  } finally {
    busy.value = false;
  }
}
</script>
