<template>
  <!-- A square signal lamp in a chip -->
  <Badge :variant="state === 'live' ? 'success' : state === 'polling' ? 'warning' : 'outline'" :title="$ts(`timetable.live.${state}-hint`)">
    <span class="size-1.5 bg-current" :class="state === 'live' && 'motion-safe:animate-pulse'" aria-hidden="true" />
    {{ $t(`timetable.live.${state}`) }}
  </Badge>
</template>

<script lang="ts" setup>
import type { LiveState } from "~/composables/useLiveStream";

defineProps<{ state: LiveState }>();
const { $ts } = useI18n();
</script>
