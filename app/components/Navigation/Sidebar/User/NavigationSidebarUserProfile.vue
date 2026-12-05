<template>
  <div class="flex w-full min-w-0 items-center gap-3">
    <div class="flex size-9 shrink-0 items-center justify-center bg-primary/15 text-highlight hud-chamfer-sm group-data-[collapsible=icon]:size-8">
      <LucideUser v-if="user" :size="16" aria-hidden="true" />
      <LucideUserRoundX v-else :size="16" aria-hidden="true" />
    </div>
    <span v-if="expanded" class="flex min-w-0 grow flex-col items-start text-left">
      <span class="w-full truncate font-headline text-sm font-semibold uppercase tracking-[0.06em] text-sidebar-accent-foreground">
        {{ user ? user.cmdrName || user.nickname : $t("layout-default.menu.guest") }}
      </span>
      <span class="hud-label w-full truncate text-[0.625rem] text-sidebar-muted-foreground">
        <template v-if="user">{{ user.squadronRank ? $t("ranks." + user.squadronRank) : user.nickname }}</template>
        <template v-else>{{ $t("layout-default.menu.not-signed-in") }}</template>
      </span>
    </span>
    <slot v-if="expanded" />
  </div>
</template>

<script lang="ts" setup>
// The "operator" block: avatar tile, commander name and squadron rank.
defineProps<{
  user?: User | null;
  expanded?: boolean;
}>();
</script>
