<template>
  <div class="grid gap-6">
    <AuthHeading code="DEVICE" :label="$ts('label')" :title="$ts('title')" :description="approved ? undefined : $ts(passiveToken ? 'passive-description' : 'code-description')" />

    <template v-if="approved">
      <HudAlert variant="success" :title="$ts('approved-title')">{{ $t("approved-description") }}</HudAlert>
      <i18n-link :to="{ name: 'index' }" :class="buttonVariants({ variant: 'secondary' })">{{ $t("to-home") }}</i18n-link>
    </template>

    <template v-else-if="passiveToken">
      <HudAlert variant="warning">{{ $t("passive-warning", { name: user?.cmdrName ?? "" }) }}</HudAlert>
      <HudAlert v-if="error" variant="error">{{ error }}</HudAlert>
      <Button type="button" variant="primary" :disabled="busy" @click="approve(passiveToken, 'passive')">
        <LucideLoaderCircle v-if="busy" class="animate-spin" />
        {{ $t("approve") }}
      </Button>
      <i18n-link :to="{ name: 'index' }" :class="buttonVariants({ variant: 'tertiary' })">{{ $t("deny") }}</i18n-link>
    </template>

    <form v-else class="grid gap-4" novalidate @submit.prevent="approve(digits, 'quick')">
      <div class="grid gap-2">
        <Label for="device-code">{{ $t("code") }}</Label>
        <Input
          id="device-code"
          v-model="code"
          inputmode="numeric"
          autocomplete="off"
          maxlength="7"
          placeholder="000 000"
          class="hud-readout h-14 text-center text-2xl tracking-[0.5em]"
        />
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

// Approves a sign-in started in the desktop app: either the 6-digit code it shows ("quick login"),
// or a link it opened with ?token=<uuid> ("passive login"). Both need this browser's session.
definePageMeta({
  layout: "centered",
  middleware: ["auth"],
});

const route = useRoute();
const router = useRouter();
const { user } = useAuth();
const { $api } = useNuxtApp();
const { $ts } = useI18n();
const authApi = authRepository($api);
const { message } = useApiError();

useHead({ title: () => `${$ts("title")} | Ruehrstaat Squadron` });

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const queryToken = typeof route.query.token === "string" ? route.query.token : null;
const passiveToken = ref(queryToken && UUID.test(queryToken) ? queryToken : null);
if (queryToken) router.replace({ query: { ...route.query, token: undefined } });

const code = ref("");
// The app may show the code grouped ("123 456"): only the digits count.
const digits = computed(() => code.value.replace(/\D/g, ""));
const busy = ref(false);
const error = ref<string | null>(null);
const approved = ref(false);

async function approve(token: string, kind: "quick" | "passive") {
  busy.value = true;
  error.value = null;
  try {
    await (kind === "quick" ? authApi.approveQuickLogin(token) : authApi.approvePassiveLogin(token));
    approved.value = true;
  } catch (err) {
    error.value = isRateLimited(err) ? message(err) : $ts(kind === "quick" ? "code-invalid" : "link-invalid");
    if (kind === "quick") code.value = "";
  } finally {
    busy.value = false;
  }
}
</script>
