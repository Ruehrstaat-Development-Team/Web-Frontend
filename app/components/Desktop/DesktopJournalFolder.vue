<template>
  <div class="grid grid-cols-1 gap-3">
    <HudAlert v-if="journal.error && !journal.dir" variant="error">
      {{ $t(folder ? "desktop.status.journal-missing-choose" : "desktop.status.journal-missing") }}
    </HudAlert>

    <dl v-if="journal.dir" class="grid grid-cols-1 gap-1">
      <dt class="text-sm text-muted-foreground">{{ $t("desktop.status.folder") }}</dt>
      <!-- The whole path: which drive and Steam library it is matters, and that's the start. -->
      <dd class="hud-readout text-xs leading-relaxed wrap-anywhere">
        <template v-for="(part, index) in pathParts" :key="index">{{ part }}<wbr /></template>
      </dd>
      <dd v-if="sourceText" class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-xs">
        <span class="text-muted-foreground">{{ sourceText }}</span>
        <button v-if="folder?.source === 'chosen'" type="button" :class="cn(buttonVariants({ variant: 'link' }), 'text-xs')" :disabled="busy" @click="reset">
          {{ $t("desktop.folder.reset") }}
        </button>
      </dd>
    </dl>

    <HudAlert v-if="journal.error && journal.dir" variant="error">{{ $t("desktop.status.journal-unreadable") }}</HudAlert>

    <template v-if="folder && folder.source !== 'env'">
      <div class="flex flex-wrap gap-2">
        <Button v-if="folder.fromGame" type="button" variant="outline" size="sm" :disabled="busy" @click="choose('game')">
          <LucideLoaderCircle v-if="picking === 'game'" class="animate-spin" aria-hidden="true" />
          <LucideGamepad2 v-else aria-hidden="true" />
          {{ $t("desktop.folder.choose-game") }}
        </Button>
        <Button type="button" variant="outline" size="sm" :disabled="busy" @click="choose('folder')">
          <LucideLoaderCircle v-if="picking === 'folder'" class="animate-spin" aria-hidden="true" />
          <LucideFolderOpen v-else aria-hidden="true" />
          {{ $t("desktop.folder.choose-folder") }}
        </Button>
      </div>
      <p :class="cn('text-xs text-muted-foreground', !hint && 'hidden')" aria-live="polite">{{ hint }}</p>
    </template>

    <HudAlert v-if="notice" :variant="notice.variant">
      {{ notice.text }}
      <span v-if="notice.dir" class="hud-readout mt-1.5 block text-xs wrap-anywhere">{{ notice.dir }}</span>
    </HudAlert>
  </div>
</template>

<script lang="ts" setup>
// Where the desktop app reads the journal: found automatically, or chosen here from the game's
// program file or as the folder itself. The app opens the file window; this only asks for it.
import type { DeepReadonly } from "vue";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { DesktopBridgeError } from "~/utils/desktopBridge";

const props = defineProps<{ status: DeepReadonly<DesktopStatus> }>();

const desktop = useDesktop();
const { $ts } = useI18n();

const picking = ref<"game" | "folder" | null>(null);
const resetting = ref(false);
const notice = ref<{ variant: "success" | "error"; text: string; dir?: string } | null>(null);

/** Missing in app versions that can't change the folder: then only the folder is shown. */
const folder = computed(() => props.status.journalFolder);
const journal = computed(() => props.status.journal);
const busy = computed(() => picking.value !== null || resetting.value);

/** Line breaks fall after the separators, not in the middle of a folder name. */
const pathParts = computed(() => journal.value.dir.split(/(?<=[\\/])/));

const sourceText = computed(() => {
  switch (folder.value?.source) {
    case "chosen":
      return $ts("desktop.folder.source-chosen");
    case "env":
      return $ts("desktop.folder.source-env");
    case "auto":
      return $ts("desktop.folder.source-auto");
    default:
      return "";
  }
});

/** How to find the folder: while nothing works, and while the file window is open. */
const hint = computed(() => {
  if (picking.value) return $ts("desktop.folder.picking");
  if (journal.value.dir && !journal.value.error) return "";
  return $ts(folder.value?.fromGame ? "desktop.folder.game-hint" : "desktop.folder.folder-hint");
});

const REASONS: DesktopFolderReason[] = ["unknown-install", "missing", "no-journal", "env", "busy"];

function failure(error: unknown) {
  if (error instanceof DesktopBridgeError && REASONS.includes(error.reason as DesktopFolderReason)) {
    return { variant: "error" as const, text: $ts(`desktop.folder.${error.reason}`), dir: error.dir || undefined };
  }
  return { variant: "error" as const, text: $ts("desktop.status.app-error") };
}

async function choose(from: "game" | "folder") {
  picking.value = from;
  notice.value = null;
  try {
    const chosen = await desktop.chooseJournalFolder(from, {
      title: $ts(`desktop.folder.${from}-title`),
      button: $ts(`desktop.folder.${from}-button`),
    });
    if (chosen) notice.value = { variant: "success", text: $ts("desktop.folder.chosen") };
  } catch (error) {
    notice.value = failure(error);
  } finally {
    picking.value = null;
  }
}

async function reset() {
  resetting.value = true;
  notice.value = null;
  try {
    await desktop.resetJournalFolder();
  } catch (error) {
    notice.value = failure(error);
  } finally {
    resetting.value = false;
  }
}
</script>
