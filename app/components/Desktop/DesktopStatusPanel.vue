<template>
  <HudPanel :title="$ts('desktop.status.title')" :icon="LucideMonitorCog" rail>
    <div class="grid gap-5">
      <section class="grid gap-2">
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

      <section class="grid gap-3">
        <HudSectionLabel as="h3">{{ $t("desktop.status.journal") }}</HudSectionLabel>
        <HudAlert v-if="status.journal.error" variant="error">
          {{ status.journal.dir ? $t("desktop.status.journal-error", { dir: status.journal.dir }) : $t("desktop.status.journal-missing") }}
        </HudAlert>
        <dl class="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-sm">
          <template v-if="status.journal.commander">
            <dt class="text-muted-foreground">{{ $t("desktop.status.commander") }}</dt>
            <dd class="truncate font-medium">CMDR {{ status.journal.commander }}</dd>
          </template>
          <template v-if="status.journal.file">
            <dt class="text-muted-foreground">{{ $t("desktop.status.file") }}</dt>
            <dd class="hud-readout truncate text-xs" :title="status.journal.file">{{ status.journal.file }}</dd>
          </template>
          <template v-if="status.journal.dir">
            <dt class="text-muted-foreground">{{ $t("desktop.status.folder") }}</dt>
            <dd class="hud-readout truncate text-xs" :title="status.journal.dir">{{ status.journal.dir }}</dd>
          </template>
        </dl>
        <p v-if="commanderMismatch" class="text-xs text-warning">{{ $t("desktop.status.commander-mismatch", { name: status.journal.commander }) }}</p>
      </section>

      <div class="grid grid-cols-4 gap-3">
        <HudStat :label="$ts('desktop.status.sent')" :value="status.journal.sent" size="sm" tone="success" />
        <HudStat :label="$ts('desktop.status.queued')" :value="status.journal.queued" size="sm" />
        <HudStat :label="$ts('desktop.status.rejected')" :value="status.journal.rejected" size="sm" :tone="status.journal.rejected ? 'warning' : 'default'" />
        <HudStat :label="$ts('desktop.status.failed')" :value="status.journal.failed" size="sm" :tone="status.journal.failed ? 'destructive' : 'default'" />
      </div>

      <HudDivider />

      <button
        type="button"
        role="switch"
        :aria-checked="status.uploading"
        :disabled="busy"
        class="flex cursor-pointer items-center justify-between gap-4 border border-border px-4 py-3 text-left transition-colors hover:border-primary/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-60"
        @click="toggleUploading"
      >
        <span>
          <span class="block text-sm font-medium">{{ $t("desktop.status.uploading") }}</span>
          <span class="block text-xs text-muted-foreground">{{ $t(status.uploading ? "desktop.status.uploading-on" : "desktop.status.uploading-off") }}</span>
        </span>
        <span :class="['relative h-5 w-9 shrink-0 border transition-colors', status.uploading ? 'border-primary bg-primary/30' : 'border-border bg-muted']" aria-hidden="true">
          <span :class="['absolute top-0.5 size-3.5 transition-all', status.uploading ? 'left-[1.1rem] bg-highlight' : 'left-0.5 bg-muted-foreground']" />
        </span>
      </button>

      <dl class="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
        <dt>{{ $t("desktop.status.device") }}</dt>
        <dd class="truncate text-foreground">{{ status.deviceName }}</dd>
        <dt>{{ $t("desktop.status.credential") }}</dt>
        <dd :class="status.secretStore === 'file' ? 'text-warning' : 'text-foreground'">
          {{ $t(status.secretStore === "file" ? "desktop.status.credential-file" : "desktop.status.credential-keyring") }}
        </dd>
        <dt>{{ $t("desktop.status.version") }}</dt>
        <dd class="hud-readout text-foreground">{{ status.version }} · {{ status.os }}</dd>
      </dl>

      <HudAlert v-if="error" variant="error">{{ error }}</HudAlert>

      <div v-if="status.linked" class="flex flex-wrap gap-2">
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
      </div>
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
const error = ref<string | null>(null);

const commanderMismatch = computed(() => {
  const linked = props.status.user?.cmdrName;
  const playing = props.status.journal.commander;
  return !!linked && !!playing && linked.toLowerCase() !== playing.toLowerCase();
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

function toggleUploading() {
  return run(() => desktop.setUploading(!props.status.uploading));
}

function unlink() {
  return run(async () => {
    await desktop.unlink();
    confirming.value = false;
  });
}
</script>
