<template>
  <PageHeader :page-title="$ts('title')" :label="$ts('label')" :description="$ts('description')">
    <template #readout>
      <span class="flex items-center gap-2 text-sm font-medium" :class="connectionTone" role="status">
        <span class="size-2 rounded-full bg-current" :class="connection === 'live' && 'animate-pulse'" aria-hidden="true" />
        {{ $t(`connection.${connection}`) }}
      </span>
    </template>
  </PageHeader>
  <PageContent class="pb-16">
    <HudAlert v-if="connection === 'lost'" variant="error" class="mb-6" :title="$ts('lost-title')">{{ $t("lost") }}</HudAlert>
    <div class="grid items-start gap-6 @5xl/main:grid-cols-[24rem_minmax(0,1fr)]">
      <DesktopStatusPanel v-if="status" :status="status" />
      <DesktopJournalList :entries="entries" />
    </div>
  </PageContent>
</template>

<script lang="ts" setup>
// The journal as the desktop app reads it, line by line, with what happened to each line.
definePageMeta({
  middleware: ["auth", "desktop"],
});

const desktop = useDesktop();
const status = desktop.status;
const entries = desktop.entries;
const connection = desktop.connection;
const { $ts } = useI18n();

useHead({ title: () => `${$ts("title")} | Ruehrstaat Squadron` });

const connectionTone = computed(
  () =>
    ({
      live: "text-success",
      connecting: "text-muted-foreground",
      lost: "text-destructive",
      none: "text-muted-foreground",
    })[connection.value]
);
</script>
