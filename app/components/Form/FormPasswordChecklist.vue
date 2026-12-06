<template>
  <ul class="grid grid-cols-1 gap-x-4 gap-y-1 text-xs sm:grid-cols-2" :aria-label="$ts('password-policy.title')">
    <li v-for="(met, requirement) in checks" :key="requirement" :class="cn('flex items-center gap-2 transition-colors', met ? 'text-success' : 'text-muted-foreground')">
      <LucideCheck v-if="met" class="size-3.5 shrink-0" aria-hidden="true" />
      <span v-else class="mx-[0.3rem] size-1.5 shrink-0 bg-current" aria-hidden="true" />
      <span>{{ $t(`password-policy.${requirement}`, { count: PASSWORD_MIN_LENGTH }) }}</span>
      <span class="sr-only">{{ met ? $t("password-policy.met") : $t("password-policy.missing") }}</span>
    </li>
  </ul>
</template>

<script lang="ts" setup>
import { cn } from "@/lib/utils";

// Live view of the API password policy while typing a new password.
const props = defineProps<{ password?: string | null }>();
const checks = computed(() => checkPassword(props.password ?? ""));
</script>
