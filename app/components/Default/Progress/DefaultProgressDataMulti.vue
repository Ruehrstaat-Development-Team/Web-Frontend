<template>
  <div>
    <div class="hud-bar relative flex h-1.5 w-full overflow-hidden bg-muted">
      <div v-for="item in items" :key="item.name" :style="{ width: item.value + '%', background: item.color }" class="h-full transition-[width] duration-500 ease-out" />
    </div>
    <ul class="mt-3 flex flex-wrap gap-x-6 gap-y-2">
      <li v-for="item in items" :key="item.name" class="flex items-center gap-2">
        <span class="size-2 shrink-0" :style="{ background: item.color }" aria-hidden="true" />
        <span class="hud-label text-muted-foreground">{{ item.name }}</span>
        <span class="hud-readout text-sm text-foreground">{{ item.dataString || $tn(item.value / 100, PERCENT) }}</span>
      </li>
    </ul>
  </div>
</template>

<script lang="ts" setup>
const PERCENT: Intl.NumberFormatOptions = { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 };

defineProps({
  items: {
    type: Array as PropType<Array<{ name: string; value: number; color: string; dataString?: string }>>,
    default: null,
  },
});
</script>

<style scoped>
.hud-bar::after {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  background-image: repeating-linear-gradient(90deg, transparent 0 calc(10% - 1px), var(--background) calc(10% - 1px) 10%);
  opacity: 0.6;
}
</style>
