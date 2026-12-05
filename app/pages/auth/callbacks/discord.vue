<template>
  <div class="flex items-center gap-5" role="status">
    <DefaultLoader :size="32" />
    <div>
      <HudSectionLabel code="OAUTH">Discord</HudSectionLabel>
      <p class="mt-2 font-headline text-lg font-semibold uppercase tracking-wide">{{ $t("processing") }}</p>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { toast } from "vue-sonner";

definePageMeta({
  layout: "centered",
});

// The API's Discord callback has set the refresh cookie (or not) and sent us here with ?success=.
const route = useRoute();
const { completeDiscordLogin } = useAuth();
const { $localeRoute, $ts } = useNuxtApp();

useHead({ title: () => `${$ts("title")} | Ruehrstaat Squadron` });

onMounted(async () => {
  let returnTo: string | null = null;
  try {
    const result = await completeDiscordLogin(route.query.success === "true");
    returnTo = safeRedirectTarget(result.returnTo);
    if (result.user) {
      toast.success($ts("success"));
      await navigateTo(returnTo ?? $localeRoute({ name: "index" }), { replace: true });
      return;
    }
  } catch {
    // Falls through to the failure path below.
  }
  toast.error($ts("failed"));
  await navigateTo($localeRoute({ name: "login", query: returnTo ? { redirect: returnTo } : {} }), { replace: true });
});
</script>
