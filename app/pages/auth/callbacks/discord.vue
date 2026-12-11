<template>
  <FormLoginOtp v-if="mfa" v-model="otp" :busy="busy" :error="error" @submit="submitOtp" @back="toLogin()" />
  <div v-else class="flex items-center gap-5" role="status">
    <DefaultLoader :size="32" />
    <div>
      <HudSectionLabel>Discord</HudSectionLabel>
      <p class="mt-2 font-headline text-lg font-semibold">{{ $t("processing") }}</p>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { toast } from "vue-sonner";

definePageMeta({
  layout: "centered",
});

// The API's Discord callback sends us here with ?success=true (refresh cookie set), ?success=mfa
// (account with TOTP: the pending login is in an HttpOnly cookie for POST auth/login/totp) or ?success=false.
const route = useRoute();
const { completeDiscordLogin, loginDiscordTotp, takeDiscordReturnTo } = useAuth();
const { $localeRoute, $ts } = useNuxtApp();
const { message } = useApiError();

useHead({ title: () => `${$ts("title")} | Ruehrstaat Squadron` });

let returnTo: string | null = null;
const mfa = ref(false);
const otp = ref("");
const busy = ref(false);
const error = ref<string | null>(null);

async function finish() {
  toast.success($ts("success"));
  await navigateTo(returnTo ?? $localeRoute({ name: "index" }), { replace: true });
}

function toLogin() {
  return navigateTo($localeRoute({ name: "login", query: returnTo ? { redirect: returnTo } : {} }), { replace: true });
}

async function submitOtp() {
  busy.value = true;
  error.value = null;
  try {
    await loginDiscordTotp(otp.value.trim());
    await finish();
  } catch (err) {
    if (isApiError(err, ApiErrorCode.WrongOtp) || isNetworkError(err)) {
      // The pending login is still there: try another code.
      error.value = message(err);
      otp.value = "";
    } else {
      // The API ended the login (expired, too many codes, banned, ...): start over.
      toast.error(getHttpStatus(err) === 400 ? $ts("expired") : message(err));
      await toLogin();
    }
  } finally {
    busy.value = false;
  }
}

onMounted(async () => {
  returnTo = safeRedirectTarget(takeDiscordReturnTo());
  if (route.query.success === "mfa") {
    mfa.value = true;
    return;
  }
  try {
    if (route.query.success === "true" && (await completeDiscordLogin())) {
      await finish();
      return;
    }
  } catch {
    // Falls through to the failure path below.
  }
  toast.error($ts("failed"));
  await toLogin();
});
</script>
