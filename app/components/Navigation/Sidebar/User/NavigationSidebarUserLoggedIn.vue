<template>
  <DropdownMenu>
    <NavigationSidebarTooltip>
      <!-- aria-expanded, not data-state: the tooltip sets data-state on the same element. -->
      <DropdownMenuTrigger
        class="flex w-full cursor-pointer items-center px-2 py-1.5 outline-none transition-colors hover:bg-sidebar-muted focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sidebar-ring aria-expanded:bg-sidebar-muted"
      >
        <NavigationSidebarUserProfile :user="user" :expanded="expanded">
          <LucideChevronsUpDown :size="14" class="shrink-0 text-sidebar-muted-foreground" aria-hidden="true" />
        </NavigationSidebarUserProfile>
      </DropdownMenuTrigger>
      <template #content>
        <span class="flex items-baseline gap-3">
          <span class="font-semibold">{{ user.cmdrName }}</span>
          <span class="text-xs text-muted-foreground">{{ $t("ranks." + (user.squadronRank || "none")) }}</span>
        </span>
      </template>
    </NavigationSidebarTooltip>
    <DropdownMenuContent class="w-60" side="right" align="end">
      <DropdownMenuItem as-child>
        <i18n-link :to="{ name: 'profile' }" class="flex w-full items-center gap-2">
          <LucideUser :size="16" />
          <span>{{ $t("layout-default.menu.profile") }}</span>
        </i18n-link>
      </DropdownMenuItem>
      <DropdownMenuItem as-child>
        <i18n-link :to="{ name: 'settings' }" class="flex w-full items-center gap-2">
          <LucideSettings :size="16" />
          <span>{{ $t("layout-default.menu.settings") }}</span>
        </i18n-link>
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem @click="logout()" class="text-destructive focus:bg-destructive focus:text-destructive-foreground">
        <LucideArrowLeftFromLine :size="16" />
        <span>{{ $t("layout-default.menu.logout") }}</span>
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
</template>

<script lang="ts" setup>
import { toast } from "vue-sonner";

defineProps<{
  user: User;
  expanded: boolean;
}>();

const { logout: endSession } = useAuth();
const { $ts } = useI18n();

const logout = async () => {
  try {
    await endSession();
    toast.success($ts("layout-default.toasts.logged-out"));
  } catch {
    // The local session is gone either way; the server-side one expires on its own.
    toast.success($ts("layout-default.toasts.logged-out"));
  }
};
</script>
