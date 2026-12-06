<template>
  <li :class="['relative flex flex-col gap-4 bg-muted/40 p-4 sm:flex-row sm:items-center', user.isBanned && 'opacity-70']">
    <span v-if="user.isAdmin" class="absolute inset-y-0 left-0 w-0.5 bg-primary" aria-hidden="true" />
    <div class="flex min-w-0 flex-1 items-center gap-4">
      <HudRankInsignia :rank="user.squadronRank" />
      <div class="min-w-0 space-y-1">
        <p class="flex flex-wrap items-baseline gap-x-2 font-headline font-bold tracking-wide uppercase">
          <span class="break-all">{{ user.cmdrName }}</span>
          <span v-if="self" class="hud-label text-highlight">{{ $t("you") }}</span>
        </p>
        <p class="truncate text-sm text-muted-foreground">
          {{ user.nickname }} · <span class="hud-readout">{{ user.email }}</span>
        </p>
        <ul class="flex flex-wrap gap-1.5 pt-1" :aria-label="$ts('status')">
          <li v-if="user.isAdmin">
            <Badge variant="solid">{{ $t("chip.admin") }}</Badge>
          </li>
          <li v-if="user.isEditor">
            <Badge variant="outline">{{ $t("chip.editor") }}</Badge>
          </li>
          <li v-if="user.isBanned">
            <Badge variant="destructive">{{ $t("chip.banned") }}</Badge>
          </li>
          <li v-if="!user.isActivated">
            <Badge variant="warning">{{ $t("chip.not-activated") }}</Badge>
          </li>
          <li v-if="user.hasTotp">
            <Badge variant="success">{{ $t("chip.two-factor") }}</Badge>
          </li>
          <li v-if="user.linkedDiscord">
            <Badge variant="outline">Discord · {{ user.linkedDiscord }}</Badge>
          </li>
          <li v-if="user.squadronRank !== 'none'">
            <Badge variant="default">{{ $t(`ranks.${user.squadronRank}`) }}</Badge>
          </li>
        </ul>
      </div>
    </div>
    <div class="flex shrink-0 items-center gap-2 self-end sm:self-center">
      <Button variant="outline" size="icon" :aria-label="$ts('action.edit', { name: user.cmdrName })" @click="$emit('edit')">
        <LucidePen />
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger as-child>
          <Button variant="outline" size="icon" :aria-label="$ts('action.more', { name: user.cmdrName })">
            <LucideEllipsisVertical />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" class="w-60">
          <DropdownMenuItem :disabled="self" @select="$emit('toggle-admin')">
            <LucideShieldUser />
            {{ $t(user.isAdmin ? "action.revoke-admin" : "action.make-admin") }}
          </DropdownMenuItem>
          <DropdownMenuItem @select="$emit('toggle-editor')">
            <LucidePenLine />
            {{ $t(user.isEditor ? "action.revoke-editor" : "action.make-editor") }}
          </DropdownMenuItem>
          <DropdownMenuItem :disabled="self" :class="!user.isBanned && 'text-destructive focus:text-destructive'" @select="$emit('toggle-ban')">
            <component :is="user.isBanned ? LucideCircleCheck : LucideBan" />
            {{ $t(user.isBanned ? "action.unban" : "action.ban") }}
          </DropdownMenuItem>
          <DropdownMenuItem v-if="user.hasTotp" @select="$emit('remove-totp')">
            <LucideShieldOff />
            {{ $t("action.remove-totp") }}
          </DropdownMenuItem>
          <template v-if="self">
            <DropdownMenuSeparator />
            <p class="px-2 py-1.5 text-xs text-muted-foreground">{{ $t("action.self-hint") }}</p>
          </template>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  </li>
</template>

<script lang="ts" setup>
import { LucideBan, LucideCircleCheck } from "@lucide/vue";

// Operator directory row. `self` is the signed-in admin: no admin/ban changes on yourself.
defineProps<{ user: User; self?: boolean }>();
defineEmits<{ edit: []; "toggle-admin": []; "toggle-editor": []; "toggle-ban": []; "remove-totp": [] }>();
</script>
