<template>
  <PageSettingsRow :label="$ts('preferences.language')">
    {{ $t("preferences.language-hint") }}
    <template #action>
      <div class="flex" role="radiogroup" :aria-label="$ts('preferences.language')">
        <button
          v-for="locale in $getLocales()"
          :key="locale.code"
          type="button"
          role="radio"
          :aria-checked="locale.code === $getLocale()"
          :class="optionClass(locale.code === $getLocale())"
          @click="$switchLocale(locale.code)"
        >
          {{ locale.displayName }}
        </button>
      </div>
    </template>
  </PageSettingsRow>

  <PageSettingsRow :label="$ts('preferences.appearance')">
    {{ $t(`preferences.theme-hint.${colorMode.preference}`) }}
    <template #action>
      <div class="flex" role="radiogroup" :aria-label="$ts('preferences.appearance')">
        <button
          v-for="option in modes"
          :key="option.value"
          type="button"
          role="radio"
          :aria-checked="colorMode.preference === option.value"
          :class="optionClass(colorMode.preference === option.value)"
          @click="colorMode.preference = option.value"
        >
          <component :is="option.icon" class="size-3.5" aria-hidden="true" />
          {{ $t(option.label) }}
        </button>
      </div>
    </template>
  </PageSettingsRow>
</template>

<script lang="ts" setup>
// Several rows, no single root: the page's `user` prop isn't needed here.
defineOptions({ inheritAttrs: false });
import { LucideMonitorCog, LucideMoon, LucideSun } from "@lucide/vue";
import { cn } from "@/lib/utils";

const colorMode = useColorMode();
const modes = [
  { value: "dark", label: "layout-default.menu.dark", icon: LucideMoon },
  { value: "light", label: "layout-default.menu.light", icon: LucideSun },
  { value: "system", label: "layout-default.menu.system", icon: LucideMonitorCog },
];

const optionClass = (selected: boolean) =>
  cn(
    // Joined segments: neighbours share a border, the chosen one sits on top of both.
    "relative -ms-px flex h-8 cursor-pointer items-center justify-center gap-1.5 border px-3 font-headline text-xs font-medium transition-colors first:ms-0 focus-visible:z-20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
    selected ? "z-10 border-primary bg-primary/14 font-semibold text-highlight" : "border-border text-muted-foreground hover:text-foreground"
  );
</script>
