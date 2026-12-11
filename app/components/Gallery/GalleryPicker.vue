<template>
  <div class="grid gap-2">
    <Label :for="id">{{ label }}</Label>
    <Select :model-value="model ?? NONE" :disabled="disabled" @update:model-value="(value) => (model = value === NONE ? null : String(value))">
      <SelectTrigger :id="id" class="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem :value="NONE">
          <span class="text-muted-foreground">{{ noneLabel }}</span>
        </SelectItem>
        <SelectItem v-for="option in options" :key="option.value" :value="option.value">
          {{ option.label }}
          <span v-if="option.hint" class="hud-readout text-xs text-muted-foreground">{{ option.hint }}</span>
        </SelectItem>
      </SelectContent>
    </Select>
  </div>
</template>

<script lang="ts" setup>
// Picks an album or a carrier, or none of them (null).
defineProps<{ id: string; label: string; noneLabel: string; options: { value: string; label: string; hint?: string }[]; disabled?: boolean }>();
const model = defineModel<string | null>({ required: true });

/** reka-ui's Select doesn't take an empty value. */
const NONE = "__none__";
</script>
