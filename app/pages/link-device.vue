<template>
  <div class="grid gap-6">
    <AuthHeading code="DEVICE" :label="$ts('label')" :title="$ts('title')" :description="approved ? undefined : $ts('code-description')" />

    <template v-if="approved">
      <HudAlert variant="success" :title="$ts('approved-title')">{{ $t("approved-description") }}</HudAlert>
      <i18n-link :to="{ name: 'index' }" :class="buttonVariants({ variant: 'secondary' })">{{ $t("to-home") }}</i18n-link>
    </template>

    <form v-else class="grid gap-4" novalidate @submit.prevent="approve(normalized)">
      <div class="grid gap-2">
        <Label for="device-code">{{ $t("code") }}</Label>
        <Input
          id="device-code"
          v-model="code"
          autocomplete="off"
          autocapitalize="characters"
          spellcheck="false"
          maxlength="9"
          placeholder="XXXX-XXXX"
          class="hud-readout h-14 text-center text-2xl tracking-[0.3em] uppercase"
        />
      </div>
      <HudAlert v-if="error" variant="error">{{ error }}</HudAlert>
      <Button type="submit" variant="primary" :disabled="busy || !valid">
        <LucideLoaderCircle v-if="busy" class="animate-spin" />
        {{ $t("approve") }}
      </Button>
    </form>
  </div>
</template>

<script lang="ts" setup>
import { buttonVariants } from "@/components/ui/button";

// Approves a sign-in started on another device with the XXXX-XXXX code it shows ("quick login").
// Needs a recent sign-in in this browser. The desktop app links itself on /desktop/connect instead: a link
// carrying a ready-made token could be sent to anyone, who would then approve someone else's app.
definePageMeta({
  layout: "centered",
  middleware: ["auth"],
});

const { $api } = useNuxtApp();
const { $ts } = useI18n();
const authApi = authRepository($api);
const { message } = useApiError();
const { run } = useFreshAction();

useHead({ title: () => `${$ts("title")} | Ruehrstaat Squadron` });

const code = ref("");
// The API ignores case, dashes and spaces; codes use letters and digits without 0, 1, I and O.
const normalized = computed(() => code.value.toUpperCase().replace(/[\s-]/g, ""));
const valid = computed(() => /^[A-HJ-NP-Z2-9]{8}$/.test(normalized.value));
const busy = ref(false);
const error = ref<string | null>(null);
const approved = ref(false);

async function approve(token: string) {
  busy.value = true;
  error.value = null;
  try {
    // Undefined when the user cancelled the re-authentication.
    if (!(await run(() => authApi.approveQuickLogin(token)))) return;
    approved.value = true;
  } catch (err) {
    if (isApiError(err, ApiErrorCode.InvalidToken)) {
      error.value = $ts("code-invalid");
      code.value = "";
    } else {
      error.value = message(err);
    }
  } finally {
    busy.value = false;
  }
}
</script>
