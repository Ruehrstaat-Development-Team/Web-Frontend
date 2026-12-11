<template>
  <PageSettingsRow label="Discord">
    <span v-if="user.linkedDiscord" class="hud-readout text-foreground">@{{ user.linkedDiscord }}</span>
    <span v-else>{{ $t("discord.off-description") }}</span>
    <template #action>
      <template v-if="user.linkedDiscord && confirmingUnlink">
        <Button type="button" variant="ghost" size="sm" @click="confirmingUnlink = false">{{ $t("common.cancel") }}</Button>
        <Button type="button" variant="destructive" size="sm" :disabled="busy" @click="unlink">
          <LucideLoaderCircle v-if="busy" class="animate-spin" />
          {{ $t("discord.unlink-confirm") }}
        </Button>
      </template>
      <Button v-else-if="user.linkedDiscord" type="button" variant="outline" size="sm" @click="confirmingUnlink = true">{{ $t("discord.unlink") }}</Button>
      <Button v-else type="button" variant="outline" size="sm" :disabled="busy" @click="link">
        <LucideLoaderCircle v-if="busy" class="animate-spin" />
        <Icon v-else name="rst:discord" class="text-[#5865f2]" />
        {{ $t("discord.link") }}
      </Button>
    </template>
  </PageSettingsRow>
  <p v-if="error" class="px-6 pb-3 text-sm text-destructive" role="alert">{{ error }}</p>
</template>

<script lang="ts" setup>
import { toast } from "vue-sonner";

defineProps<{ user: User }>();

const route = useRoute();
const router = useRouter();
const { $api, $localePath } = useNuxtApp();
const { $ts } = useI18n();
const { reloadUser } = useAuth();
const { run } = useFreshAction();
const userApi = userRepository($api);
const { message } = useApiError();

const busy = ref(false);
const error = ref<string | null>(null);
const confirmingUnlink = ref(false);

// The API's link callback sends the browser back here with ?success=true|false&rs=1.
onMounted(async () => {
  if (route.query.rs === undefined) return;
  const success = route.query.success === "true";
  await router.replace({ query: { ...route.query, success: undefined, rs: undefined } });
  if (success) {
    await reloadUser().catch(() => undefined);
    toast.success($ts("discord.linked"));
  } else {
    toast.error($ts("discord.link-failed"));
  }
});

async function link() {
  busy.value = true;
  error.value = null;
  try {
    const returnTo = new URL($localePath({ name: "settings" }), window.location.origin).toString();
    const result = await run(() => userApi.beginDiscordLink(returnTo));
    if (result) {
      window.location.assign(result.url);
      return;
    }
  } catch (err) {
    error.value = message(err);
  }
  busy.value = false;
}

async function unlink() {
  busy.value = true;
  error.value = null;
  try {
    const done = await run(() => userApi.unlinkDiscord());
    if (!done) return;
    confirmingUnlink.value = false;
    await reloadUser();
    toast.success($ts("discord.unlinked"));
  } catch (err) {
    error.value = message(err);
  } finally {
    busy.value = false;
  }
}
</script>
