<template>
  <PageHeader :page-title="$ts('title')" :label="$ts('label')" label-code="CFG" :description="$ts('description')" />
  <PageContent v-if="user" class="pb-16">
    <div class="grid gap-10">
      <section v-for="group in groups" :key="group.id" class="grid gap-4" :aria-labelledby="`settings-${group.id}`">
        <HudSectionLabel :id="`settings-${group.id}`" as="h2" :code="group.code">{{ $t(`groups.${group.id}`) }}</HudSectionLabel>
        <div class="grid items-start gap-4 @4xl/main:grid-cols-2">
          <component :is="panel" v-for="(panel, index) in group.panels" :key="index" :user="user" />
        </div>
      </section>
    </div>
  </PageContent>
</template>

<script lang="ts" setup>
import {
  PageSettingsDiscord,
  PageSettingsEmail,
  PageSettingsPasskeys,
  PageSettingsPassword,
  PageSettingsPreferences,
  PageSettingsProfile,
  PageSettingsSessions,
  PageSettingsTwoFactor,
} from "#components";

definePageMeta({
  middleware: ["auth"],
});

const { user } = useAuth();
const { $ts } = useI18n();

useHead({
  title: () => `${$ts("title")} | Ruehrstaat Squadron`,
  meta: [{ name: "description", content: () => $ts("description") }],
});

const groups = [
  { id: "account", code: "01", panels: [PageSettingsProfile, PageSettingsEmail, PageSettingsPassword] },
  { id: "security", code: "02", panels: [PageSettingsTwoFactor, PageSettingsPasskeys, PageSettingsDiscord, PageSettingsSessions] },
  { id: "interface", code: "03", panels: [PageSettingsPreferences] },
];
</script>
