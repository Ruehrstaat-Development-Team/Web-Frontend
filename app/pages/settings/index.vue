<template>
  <PageHeader :page-title="$ts('title')" :label="$ts('label')" :description="$ts('description')" />
  <PageContent v-if="user" class="pb-16">
    <!-- Two independent columns on wide screens, so an open editor only pushes down its own column. -->
    <div class="grid items-start gap-6 @5xl/main:grid-cols-2">
      <div v-for="(column, index) in columns" :key="index" class="grid gap-6">
        <HudPanel v-for="group in column" :id="`settings-${group.id}`" :key="group.id" :title="$ts(`groups.${group.id}`)" :icon="group.icon" :padded="false" class="scroll-mt-16 @container/panel">
          <component :is="panel" v-for="(panel, panelIndex) in group.panels" :key="panelIndex" :user="user" />
        </HudPanel>
      </div>
    </div>
  </PageContent>
</template>

<script lang="ts" setup>
import { LucideIdCard, LucideKeyRound, LucideMonitorCog, LucideMonitorSmartphone, LucideSlidersHorizontal } from "@lucide/vue";
import {
  PageSettingsCmdrName,
  PageSettingsDesktop,
  PageSettingsDiscord,
  PageSettingsEmail,
  PageSettingsOtherCommanders,
  PageSettingsPasskeys,
  PageSettingsPassword,
  PageSettingsPreferences,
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

const desktop = useDesktop();

const columns = computed(() => [
  [
    // First inside the desktop app: there they are what this page is opened for, and nowhere else.
    ...(desktop.inApp.value ? [{ id: "desktop", icon: LucideMonitorCog, panels: [PageSettingsDesktop] }] : []),
    { id: "commander", icon: LucideIdCard, panels: [PageSettingsCmdrName, PageSettingsOtherCommanders] },
    { id: "sign-in", icon: LucideKeyRound, panels: [PageSettingsEmail, PageSettingsPassword, PageSettingsTwoFactor, PageSettingsPasskeys, PageSettingsDiscord] },
  ],
  [
    { id: "devices", icon: LucideMonitorSmartphone, panels: [PageSettingsSessions] },
    { id: "interface", icon: LucideSlidersHorizontal, panels: [PageSettingsPreferences] },
  ],
]);
</script>
