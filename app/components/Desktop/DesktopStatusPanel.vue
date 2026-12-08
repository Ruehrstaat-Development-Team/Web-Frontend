<template>
  <HudPanel :title="$ts('desktop.status.title')" :icon="LucideMonitorCog" rail>
    <!-- grid-cols-1 lets the column shrink to the panel: an implicit column would grow to the longest unbreakable text. -->
    <div class="@container/status grid grid-cols-1 gap-5">
      <section class="grid grid-cols-1 gap-2">
        <HudSectionLabel as="h3">{{ $t("desktop.status.account") }}</HudSectionLabel>
        <template v-if="status.linked">
          <p class="text-sm">
            <span class="font-medium">{{ status.user ? `CMDR ${status.user.cmdrName}` : $t("desktop.status.linked-unknown") }}</span>
          </p>
          <HudAlert v-if="status.userError" variant="warning">{{ $t("desktop.status.api-unreachable") }}</HudAlert>
          <HudAlert v-else-if="status.user && status.user.id !== user?.id" variant="warning">
            {{ $t("desktop.status.other-account", { linked: status.user.cmdrName, current: user?.cmdrName ?? "" }) }}
            <i18n-link :to="{ name: 'desktop-connect' }" :class="buttonVariants({ variant: 'link' })">{{ $t("desktop.status.relink") }}</i18n-link>
          </HudAlert>
        </template>
        <template v-else>
          <p class="text-sm text-muted-foreground">{{ $t("desktop.status.not-linked") }}</p>
          <i18n-link :to="{ name: 'desktop-connect' }" :class="cn(buttonVariants({ variant: 'primary', size: 'sm' }), 'justify-self-start')">
            <LucideLink aria-hidden="true" />
            {{ $t("desktop.status.link") }}
          </i18n-link>
        </template>
      </section>

      <HudDivider />

      <section class="grid grid-cols-1 gap-3">
        <HudSectionLabel as="h3">{{ $t("desktop.status.journal") }}</HudSectionLabel>
        <dl v-if="status.journal.commander" class="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-4 text-sm">
          <dt class="text-muted-foreground">{{ $t("desktop.status.commander") }}</dt>
          <dd class="truncate">
            <span class="font-medium">CMDR {{ status.journal.commander }}</span>
            <span v-if="commander === 'alt'" class="text-muted-foreground"> · {{ $t("desktop.status.commander-alt") }}</span>
          </dd>
        </dl>
        <HudAlert v-if="commander === 'other' && holdsBack" variant="warning">
          {{ $t("desktop.status.commander-held-back", { name: status.journal.commander }) }}
          <i18n-link :to="{ name: 'settings', hash: '#other-commanders' }" :class="cn(buttonVariants({ variant: 'link' }), 'block h-auto p-0')">
            {{ $t("desktop.status.commander-add") }}
          </i18n-link>
        </HudAlert>
        <p v-else-if="commander === 'other'" class="text-xs text-warning">{{ $t("desktop.status.commander-mismatch", { name: status.journal.commander }) }}</p>
        <HudAlert v-if="status.journal.error" variant="error">
          {{ $t(journalProblem) }}
          <i18n-link v-if="folderInSettings" :to="{ name: 'settings' }" :class="cn(buttonVariants({ variant: 'link' }), 'block h-auto p-0')">
            {{ $t("desktop.status.choose-in-settings") }}
          </i18n-link>
        </HudAlert>
        <p v-if="status.linked && !status.uploading" class="text-xs text-warning">
          {{ $t("desktop.status.paused") }}
          <i18n-link :to="{ name: 'settings' }" class="font-medium underline underline-offset-2 hover:text-foreground">{{ $t("desktop.status.resume-in-settings") }}</i18n-link>
        </p>
      </section>

      <!-- Two by two in the narrow panel: "Fehlgeschlagen" doesn't fit a quarter of it. -->
      <div class="grid grid-cols-2 gap-x-3 gap-y-4 @sm/status:grid-cols-4">
        <HudStat :label="$ts('desktop.status.sent')" :value="status.journal.sent" size="sm" tone="success" />
        <HudStat :label="$ts('desktop.status.queued')" :value="status.journal.queued" size="sm" />
        <HudStat :label="$ts('desktop.status.rejected')" :value="status.journal.rejected" size="sm" :tone="status.journal.rejected ? 'warning' : 'default'" />
        <HudStat :label="$ts('desktop.status.failed')" :value="status.journal.failed" size="sm" :tone="status.journal.failed ? 'destructive' : 'default'" />
      </div>

      <HudDivider />

      <HudAlert v-if="error" variant="error">{{ error }}</HudAlert>

      <Collapsible v-model:open="debugOpen" class="grid grid-cols-1">
        <div class="flex flex-wrap items-center gap-2">
          <template v-if="status.linked">
            <template v-if="confirming">
              <Button type="button" variant="ghost" size="sm" :disabled="busy" @click="confirming = false">{{ $t("common.cancel") }}</Button>
              <Button type="button" variant="destructive" size="sm" :disabled="busy" @click="unlink">
                <LucideLoaderCircle v-if="busy" class="animate-spin" aria-hidden="true" />
                {{ $t("desktop.status.unlink-confirm") }}
              </Button>
            </template>
            <Button v-else type="button" variant="outline" size="sm" @click="confirming = true">
              <LucideUnlink aria-hidden="true" />
              {{ $t("desktop.status.unlink") }}
            </Button>
          </template>
          <CollapsibleTrigger
            class="ml-auto inline-flex cursor-pointer items-center gap-1 px-1 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            {{ $t("desktop.status.debug") }}
            <LucideChevronDown class="size-3.5 transition-transform" :class="debugOpen && 'rotate-180'" aria-hidden="true" />
          </CollapsibleTrigger>
        </div>
        <CollapsibleContent>
          <dl class="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
            <template v-if="status.journal.file">
              <dt>{{ $t("desktop.status.file") }}</dt>
              <dd class="hud-readout truncate text-foreground" :title="status.journal.file">{{ status.journal.file }}</dd>
            </template>
            <dt>{{ $t("desktop.status.device") }}</dt>
            <dd class="truncate text-foreground">{{ status.deviceName }}</dd>
            <dt>{{ $t("desktop.status.credential") }}</dt>
            <dd :class="status.secretStore === 'file' ? 'text-warning' : 'text-foreground'">
              {{ $t(status.secretStore === "file" ? "desktop.status.credential-file" : "desktop.status.credential-keyring") }}
            </dd>
          </dl>
        </CollapsibleContent>
      </Collapsible>
    </div>
  </HudPanel>
</template>

<script lang="ts" setup>
import type { DeepReadonly } from "vue";
import { LucideMonitorCog } from "@lucide/vue";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const props = defineProps<{ status: DeepReadonly<DesktopStatus> }>();

const desktop = useDesktop();
const { user } = useAuth();
const { $ts } = useI18n();

const busy = ref(false);
const confirming = ref(false);
const debugOpen = ref(false);
const error = ref<string | null>(null);

// The linked account's commanders. The website's own copy is fresher when it is the same account: the app
// asks the API only every few minutes, but the API checks every upload against the newest list.
const account = computed(() => {
  const linked = props.status.user;
  if (!linked) return null;
  return user.value?.id === linked.id ? { cmdrName: user.value.cmdrName, altCmdrNames: user.value.altCmdrNames } : linked;
});

/** Who plays: the account's main commander, one of its others, or someone else. */
const commander = computed<"main" | "alt" | "other" | null>(() => {
  const playing = props.status.journal.commander;
  if (!playing || !account.value) return null;
  if (commanderKey(playing) === commanderKey(account.value.cmdrName)) return "main";
  return isOwnCommander(playing, account.value) ? "alt" : "other";
});

// Apps that know about other commanders send who plays, and the API refuses the others' lines. Older apps
// send everything with the account.
const holdsBack = computed(() => props.status.user?.altCmdrNames !== undefined);

// The folder is chosen in the settings, unless the app was started with RST_JOURNAL_DIR or is too old to choose one.
const folderInSettings = computed(() => !!props.status.journalFolder && props.status.journalFolder.source !== "env");

const journalProblem = computed(() => {
  if (props.status.journal.dir) return "desktop.status.journal-broken";
  return folderInSettings.value ? "desktop.status.journal-not-found" : "desktop.status.journal-missing";
});

async function run(action: () => Promise<void>) {
  busy.value = true;
  error.value = null;
  try {
    await action();
  } catch {
    error.value = $ts("desktop.status.app-error");
  } finally {
    busy.value = false;
  }
}

function unlink() {
  return run(async () => {
    await desktop.unlink();
    confirming.value = false;
  });
}
</script>
