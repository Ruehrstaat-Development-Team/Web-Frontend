<template>
  <HudPanel :title="$ts('desktop.status.title')" :icon="LucideMonitorCog">
    <div v-if="status" class="grid grid-cols-1 gap-5">
      <section class="grid grid-cols-1 gap-3">
        <HudSectionLabel as="h3">{{ $t("desktop.status.journal") }}</HudSectionLabel>
        <DesktopJournalFolder :status="status" />
      </section>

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
          <span class="block text-xs text-muted-foreground">{{ $t(uploadingText) }}</span>
        </span>
        <span :class="['relative h-5 w-9 shrink-0 border transition-colors', status.uploading ? 'border-primary bg-primary/30' : 'border-border bg-muted']" aria-hidden="true">
          <span :class="['absolute top-0.5 size-3.5 transition-all', status.uploading ? 'left-[1.1rem] bg-highlight' : 'left-0.5 bg-muted-foreground']" />
        </span>
      </button>
      <HudAlert v-if="error" variant="error">{{ $t("desktop.status.app-error") }}</HudAlert>
    </div>
    <HudAlert v-else-if="desktop.connection.value === 'lost'" variant="error">{{ $t("desktop.settings.unreachable") }}</HudAlert>
    <p v-else class="flex items-center gap-2 text-sm text-muted-foreground">
      <LucideLoaderCircle class="size-4 animate-spin" aria-hidden="true" />
      {{ $t("desktop.settings.connecting") }}
    </p>
  </HudPanel>
</template>

<script lang="ts" setup>
// Only on the settings page inside the desktop app: where the app reads the journal, and whether it sends.
import { LucideMonitorCog } from "@lucide/vue";

const desktop = useDesktop();
const status = desktop.status;

const busy = ref(false);
const error = ref(false);

const uploadingText = computed(() => {
  if (!status.value?.uploading) return "desktop.status.uploading-off";
  return status.value.linked ? "desktop.status.uploading-on" : "desktop.status.uploading-unlinked";
});

async function toggleUploading() {
  if (!status.value) return;
  busy.value = true;
  error.value = false;
  try {
    await desktop.setUploading(!status.value.uploading);
  } catch {
    error.value = true;
  } finally {
    busy.value = false;
  }
}
</script>
