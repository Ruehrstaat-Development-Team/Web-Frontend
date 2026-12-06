<template>
  <PageHeader :page-title="$ts('title')" :label="$ts('label')" label-code="DOSSIER">
    <template #buttons>
      <i18n-link :to="{ name: 'settings' }" :class="buttonVariants({ variant: 'secondary' })">
        <LucideSettings />
        {{ $t("edit") }}
      </i18n-link>
    </template>
  </PageHeader>
  <PageContent v-if="user" class="pb-16">
    <div class="grid items-start gap-6 @4xl/main:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <HudPanel chamfer powerbar>
        <div class="flex items-center gap-5">
          <HudRankInsignia :rank="user.squadronRank" size="lg" />
          <div class="min-w-0 space-y-1">
            <HudSectionLabel code="CMDR">{{ $t("commander") }}</HudSectionLabel>
            <p class="truncate font-headline text-3xl font-bold uppercase tracking-tight">{{ user.cmdrName }}</p>
            <p class="truncate text-sm text-muted-foreground">{{ user.nickname }}</p>
          </div>
        </div>
        <div class="mt-6 flex flex-wrap gap-2">
          <Badge variant="solid">{{ $t(`ranks.${user.squadronRank}`) }}</Badge>
          <Badge :variant="user.isSquadronMember ? 'success' : 'outline'">{{ $t(user.isSquadronMember ? "member" : "guest") }}</Badge>
          <Badge v-if="user.isAdmin" variant="warning">{{ $t("admin") }}</Badge>
        </div>
      </HudPanel>

      <HudPanel :title="$ts('account')" :icon="LucideFileUser">
        <dl class="grid gap-x-6 gap-y-5 sm:grid-cols-2">
          <div v-for="row in rows" :key="row.label" class="min-w-0">
            <dt class="hud-label text-muted-foreground">{{ row.label }}</dt>
            <dd class="mt-1 flex items-center gap-2 truncate" :class="row.mono && 'hud-readout'">
              <span v-if="row.state !== undefined" :class="['size-1.5 shrink-0', row.state ? 'bg-success' : 'bg-muted-foreground/60']" aria-hidden="true" />
              <span class="truncate">{{ row.value }}</span>
            </dd>
          </div>
        </dl>
      </HudPanel>
    </div>
  </PageContent>
</template>

<script lang="ts" setup>
import { LucideFileUser } from "@lucide/vue";
import { buttonVariants } from "@/components/ui/button";

definePageMeta({
  middleware: ["auth"],
});

const { user } = useAuth();
const { $ts } = useI18n();

useHead({
  title: () => `${$ts("title")} | Ruehrstaat Squadron`,
  meta: [{ name: "description", content: () => $ts("description") }],
});

const rows = computed(() => {
  const current = user.value;
  if (!current) return [];
  return [
    { label: $ts("email"), value: current.email, mono: true },
    { label: $ts("rank"), value: $ts(`ranks.${current.squadronRank}`) },
    { label: $ts("two-factor"), value: $ts(current.hasTotp ? "on" : "off"), state: current.hasTotp },
    { label: "Discord", value: current.linkedDiscord ? `@${current.linkedDiscord}` : $ts("not-linked"), state: !!current.linkedDiscord },
    { label: $ts("squadron"), value: $ts(current.isSquadronMember ? "member" : "guest"), state: current.isSquadronMember },
    { label: $ts("status"), value: $ts(current.isBanned ? "banned" : "active"), state: !current.isBanned },
  ];
});
</script>
