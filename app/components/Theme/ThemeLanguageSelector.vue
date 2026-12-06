<template>
  <DropdownMenu>
    <DropdownMenuTrigger as-child>
      <Button
        variant="ghost"
        :size="showLabel ? 'sm' : 'icon'"
        :class="cn('font-sans font-medium text-sidebar-foreground hover:bg-sidebar-muted hover:text-foreground', showLabel && 'h-9 w-full justify-start px-3 text-sm')"
        :aria-label="$t('layout-default.menu.toggle-language')"
      >
        <LucideGlobe />
        <template v-if="showLabel">
          <span>{{ $t("layout-default.menu.toggle-language") }}</span>
          <span class="hud-readout ml-auto text-xs uppercase text-sidebar-muted-foreground">{{ $getLocale() }}</span>
        </template>
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent class="w-56" :side="side" align="end">
      <DropdownMenuRadioGroup :model-value="$getLocale()" @update:model-value="(value) => $switchLocale(value as string)">
        <DropdownMenuRadioItem v-for="locale in $getLocales()" :key="locale.code" :value="locale.code">
          <span>{{ locale.displayName }}</span>
          <span class="hud-readout ml-auto text-[0.625rem] uppercase text-muted-foreground">{{ locale.code }}</span>
        </DropdownMenuRadioItem>
      </DropdownMenuRadioGroup>
    </DropdownMenuContent>
  </DropdownMenu>
</template>

<script lang="ts" setup>
import { cn } from "@/lib/utils";

withDefaults(defineProps<{ showLabel?: boolean; side?: "top" | "right" | "bottom" | "left" }>(), { showLabel: true, side: "right" });
</script>
