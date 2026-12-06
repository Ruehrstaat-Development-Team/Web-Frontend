<template>
  <HudPanel :title="$ts('preferences.title')" :icon="LucideSlidersHorizontal">
    <div class="grid gap-6">
      <fieldset class="grid gap-2">
        <legend class="mb-2 text-xs font-medium text-muted-foreground">{{ $t("preferences.language") }}</legend>
        <div class="grid grid-cols-2 gap-2" role="radiogroup" :aria-label="$ts('preferences.language')">
          <button
            v-for="locale in $getLocales()"
            :key="locale.code"
            type="button"
            role="radio"
            :aria-checked="locale.code === $getLocale()"
            :class="optionClass(locale.code === $getLocale())"
            @click="$switchLocale(locale.code)"
          >
            <span>{{ locale.displayName }}</span>
            <span class="hud-readout text-[0.625rem] uppercase opacity-70">{{ locale.code }}</span>
          </button>
        </div>
        <p class="text-xs text-muted-foreground">{{ $t("preferences.language-hint") }}</p>
      </fieldset>

      <fieldset class="grid gap-2">
        <legend class="mb-2 text-xs font-medium text-muted-foreground">{{ $t("preferences.appearance") }}</legend>
        <div class="grid grid-cols-3 gap-2" role="radiogroup" :aria-label="$ts('preferences.appearance')">
          <button
            v-for="option in modes"
            :key="option.value"
            type="button"
            role="radio"
            :aria-checked="colorMode.preference === option.value"
            :class="optionClass(colorMode.preference === option.value)"
            @click="colorMode.preference = option.value"
          >
            <component :is="option.icon" class="size-4" aria-hidden="true" />
            <span>{{ $t(option.label) }}</span>
          </button>
        </div>
      </fieldset>
    </div>
  </HudPanel>
</template>

<script lang="ts" setup>
import { LucideMonitorCog, LucideMoon, LucideSlidersHorizontal, LucideSun } from "@lucide/vue";
import { cn } from "@/lib/utils";

const colorMode = useColorMode();
const modes = [
  { value: "dark", label: "layout-default.menu.dark", icon: LucideMoon },
  { value: "light", label: "layout-default.menu.light", icon: LucideSun },
  { value: "system", label: "layout-default.menu.system", icon: LucideMonitorCog },
];

const optionClass = (selected: boolean) =>
  cn(
    "flex h-11 cursor-pointer items-center justify-center gap-2 border font-headline text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
    selected ? "border-primary bg-primary/14 font-semibold text-highlight" : "border-border text-muted-foreground hover:border-highlight/50 hover:text-foreground"
  );
</script>
