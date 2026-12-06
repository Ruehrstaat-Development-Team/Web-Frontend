<template>
  <DropdownMenu>
    <DropdownMenuTrigger as-child>
      <Button
        variant="ghost"
        :size="showLabel ? 'sm' : 'icon'"
        :class="cn('font-sans font-medium text-sidebar-foreground hover:bg-sidebar-muted hover:text-foreground', showLabel && 'h-9 w-full justify-start px-3 text-sm')"
        :aria-label="$t('layout-default.menu.toggle-theme')"
      >
        <component :is="current.icon" />
        <template v-if="showLabel">
          <span>{{ $t("layout-default.menu.toggle-theme") }}</span>
          <span class="hud-readout ml-auto text-xs text-sidebar-muted-foreground">{{ $t(current.label) }}</span>
        </template>
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent class="w-56" :side="side" align="end">
      <DropdownMenuRadioGroup :model-value="$colorMode.preference" @update:model-value="(value) => ($colorMode.preference = value as string)">
        <DropdownMenuRadioItem v-for="option in options" :key="option.value" :value="option.value">
          <component :is="option.icon" />
          <span>{{ $t(option.label) }}</span>
        </DropdownMenuRadioItem>
      </DropdownMenuRadioGroup>
    </DropdownMenuContent>
  </DropdownMenu>
</template>

<script lang="ts" setup>
import { LucideMonitorCog, LucideMoon, LucideSun } from "@lucide/vue";
import { cn } from "@/lib/utils";

withDefaults(defineProps<{ showLabel?: boolean; side?: "top" | "right" | "bottom" | "left" }>(), { showLabel: true, side: "right" });

const colorMode = useColorMode();
const options = [
  { value: "dark", label: "layout-default.menu.dark", icon: LucideMoon },
  { value: "light", label: "layout-default.menu.light", icon: LucideSun },
  { value: "system", label: "layout-default.menu.system", icon: LucideMonitorCog },
];
const current = computed(() => options.find((option) => option.value === colorMode.preference) ?? options[2]!);
</script>
