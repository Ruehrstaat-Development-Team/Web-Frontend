<template>
  <template v-if="status">
    <PageSettingsRow :label="$ts('desktop.status.journal')">
      <template #body>
        <DesktopJournalFolder :status="status" />
      </template>
    </PageSettingsRow>
    <PageSettingsRow :label="$ts('desktop.status.uploading')">
      {{ $t(uploadingText) }}
      <template #action>
        <button
          type="button"
          role="switch"
          :aria-checked="status.uploading"
          :aria-label="$ts('desktop.status.uploading')"
          :disabled="busy"
          :class="[
            'relative h-5 w-9 shrink-0 cursor-pointer border transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-60',
            status.uploading ? 'border-primary bg-primary/30' : 'border-border bg-muted',
          ]"
          @click="toggleUploading"
        >
          <span :class="['absolute top-0.5 size-3.5 transition-all', status.uploading ? 'left-[1.1rem] bg-highlight' : 'left-0.5 bg-muted-foreground']" aria-hidden="true" />
        </button>
      </template>
    </PageSettingsRow>
    <p v-if="error" class="px-6 pb-3 text-sm text-destructive" role="alert">{{ $t("desktop.status.app-error") }}</p>
  </template>
  <p v-else-if="desktop.connection.value === 'lost'" class="border-t border-border px-6 py-3.5 text-sm text-destructive">{{ $t("desktop.settings.unreachable") }}</p>
  <p v-else class="flex items-center gap-2 border-t border-border px-6 py-3.5 text-sm text-muted-foreground">
    <LucideLoaderCircle class="size-4 animate-spin" aria-hidden="true" />
    {{ $t("desktop.settings.connecting") }}
  </p>
</template>

<script lang="ts" setup>
// Several rows, no single root: the page's `user` prop isn't needed here.
defineOptions({ inheritAttrs: false });
// Only on the settings page inside the desktop app: where the app reads the journal, and whether it sends.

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
