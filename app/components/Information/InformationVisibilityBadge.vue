<template>
  <Badge v-if="visibility !== 'public'" :variant="visibility === 'staff' ? 'warning' : 'default'" :title="$ts(`info-visibility.${visibility}-hint`)">
    <component :is="visibility === 'staff' ? LucideLock : LucideUsers" aria-hidden="true" />
    {{ $t(`info-visibility.${visibility}`) }}
  </Badge>
</template>

<script lang="ts" setup>
import { LucideLock, LucideUsers } from "@lucide/vue";

// Public documents need no badge; members-only and staff-only ones are marked.
defineProps<{ visibility: InfoVisibility }>();
</script>
