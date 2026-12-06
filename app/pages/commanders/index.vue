<template>
  <PageHeader :page-title="$ts('title')" :label="$ts('label')" label-code="CMDR" :description="$ts('description')">
    <template #readout>
      <HudStat :label="$ts('stat-commanders')" :value="total ?? '—'" size="lg" tone="highlight" align="end" />
    </template>
  </PageHeader>

  <PageContent class="pb-16">
    <HudAlert v-if="error" variant="error" :title="$ts('load-failed')">
      {{ message(error) }}
      <Button variant="tertiary" size="sm" class="ml-1 px-0" @click="refresh()">{{ $t("retry") }}</Button>
    </HudAlert>

    <!-- Loading -->
    <div v-else-if="!groups" class="grid gap-4 sm:grid-cols-2 @4xl/main:grid-cols-3 @6xl/main:grid-cols-4" aria-hidden="true">
      <div v-for="n in 8" :key="n" class="flex items-center gap-4 bg-card p-4 hud-chamfer">
        <Skeleton class="size-12 shrink-0 rounded-none" />
        <div class="grid flex-1 gap-2">
          <Skeleton class="h-4 w-1/3 rounded-none" />
          <Skeleton class="h-5 w-2/3 rounded-none" />
        </div>
      </div>
    </div>

    <div v-else-if="!sortedGroups.length" class="grid place-items-center gap-3 py-16 text-center">
      <LucideUsers class="size-10 text-muted-foreground" aria-hidden="true" />
      <p class="text-muted-foreground">{{ $t("empty") }}</p>
    </div>

    <!-- Roster, highest rank first -->
    <div v-else class="grid gap-12">
      <section v-for="(group, index) in sortedGroups" :key="group.squadronRank" class="grid gap-4" :aria-labelledby="`rank-${group.squadronRank}`">
        <HudSectionLabel :id="`rank-${group.squadronRank}`" as="h2" :code="String(group.users.length).padStart(2, '0')">{{ $t(`ranks.${group.squadronRank}`) }}</HudSectionLabel>
        <div class="grid gap-4 sm:grid-cols-2 @4xl/main:grid-cols-3 @6xl/main:grid-cols-4">
          <CommanderCard v-for="commander in group.users" :key="commander.cmdrName" :commander="commander" :leader="index === 0" :self="commander.cmdrName === user?.cmdrName" />
        </div>
      </section>
    </div>
  </PageContent>
</template>

<script lang="ts" setup>
const { $api } = useNuxtApp();
const { $ts } = useI18n();
const { user } = useAuth();
const { message } = useApiError();

useHead({
  title: () => `${$ts("title")} | Ruehrstaat Squadron`,
  meta: [{ name: "description", content: () => $ts("description") }],
});

const { data: groups, error, refresh } = useAsyncData("commanders", () => userRepository($api).getCommanders(), { lazy: true, default: () => null });

// The API builds the groups from a map, so their order is random.
const sortedGroups = computed(() =>
  (groups.value ?? [])
    .filter((group) => group.users.length)
    .sort((a, b) => compareSquadronRank(a.squadronRank, b.squadronRank))
    .map((group) => ({ ...group, users: [...group.users].sort((a, b) => a.cmdrName.localeCompare(b.cmdrName)) }))
);
const total = computed(() => (groups.value ? sortedGroups.value.reduce((sum, group) => sum + group.users.length, 0) : null));
</script>
