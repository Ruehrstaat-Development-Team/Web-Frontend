<template>
  <DropdownMenuContent :align="align" class="w-56">
    <DropdownMenuItem v-for="item in steps" :key="item.step" :disabled="!item.possible" class="pointer-coarse:py-2.5" @select="$emit('step', item.step)">
      <component :is="item.icon" aria-hidden="true" />
      {{ $t(`information.editor.steps.${item.step}`) }}
    </DropdownMenuItem>
    <DropdownMenuSeparator />
    <DropdownMenuItem class="text-destructive focus:text-destructive pointer-coarse:py-2.5" @select="$emit('remove')">
      <LucideTrash2 aria-hidden="true" />
      {{ $t("information.editor.delete-block") }}
    </DropdownMenuItem>
  </DropdownMenuContent>
</template>

<script lang="ts" setup>
import type { Component } from "vue";
import { LucideArrowDown, LucideArrowUp, LucideIndentDecrease, LucideIndentIncrease } from "@lucide/vue";
import type { InfoMoveStep, InfoTree } from "~/utils/infoTree";

// The move steps and delete for one block, shared by the outline's ⋯ menu and the block's Move tab.
const props = withDefaults(defineProps<{ tree: InfoTree; id: string; align?: "start" | "end" }>(), { align: "end" });
defineEmits<{ step: [step: InfoMoveStep]; remove: [] }>();

const steps = computed(() =>
  (
    [
      { step: "up", icon: LucideArrowUp },
      { step: "down", icon: LucideArrowDown },
      { step: "indent", icon: LucideIndentIncrease },
      { step: "outdent", icon: LucideIndentDecrease },
    ] as { step: InfoMoveStep; icon: Component }[]
  ).map((item) => ({ ...item, possible: !!placementForStep(props.tree, props.id, item.step) }))
);
</script>
