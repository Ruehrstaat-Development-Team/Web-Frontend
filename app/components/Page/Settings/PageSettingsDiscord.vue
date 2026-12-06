<template>
  <HudPanel title="Discord" :icon="DiscordIcon">
    <template #actions>
      <Badge :variant="user.linkedDiscord ? 'success' : 'outline'">{{ $t(user.linkedDiscord ? "discord.status-on" : "discord.status-off") }}</Badge>
    </template>

    <div class="grid gap-4">
      <template v-if="user.linkedDiscord">
        <DefaultLabeledText :label="$ts('discord.account')">
          <span class="hud-readout">@{{ user.linkedDiscord }}</span>
        </DefaultLabeledText>
        <p class="text-sm text-muted-foreground">{{ $t("discord.on-description") }}</p>
        <div class="flex justify-end gap-2">
          <template v-if="confirmingUnlink">
            <Button type="button" variant="ghost" @click="confirmingUnlink = false">{{ $t("common.cancel") }}</Button>
            <Button type="button" variant="destructive" :disabled="busy" @click="unlink">
              <LucideLoaderCircle v-if="busy" class="animate-spin" />
              {{ $t("discord.unlink-confirm") }}
            </Button>
          </template>
          <Button v-else type="button" variant="outline" @click="confirmingUnlink = true">{{ $t("discord.unlink") }}</Button>
        </div>
      </template>
      <template v-else>
        <p class="text-sm text-muted-foreground">{{ $t("discord.off-description") }}</p>
        <div class="flex justify-end">
          <Button type="button" variant="secondary" :disabled="busy" @click="link">
            <LucideLoaderCircle v-if="busy" class="animate-spin" />
            <Icon v-else name="rst:discord" class="text-[#5865f2]" />
            {{ $t("discord.link") }}
          </Button>
        </div>
      </template>
      <HudAlert v-if="error" variant="error">{{ error }}</HudAlert>
    </div>
  </HudPanel>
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

const IconComponent = resolveComponent("Icon");
const DiscordIcon = (props: Record<string, unknown>) => h(IconComponent, { ...props, name: "rst:discord" });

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
