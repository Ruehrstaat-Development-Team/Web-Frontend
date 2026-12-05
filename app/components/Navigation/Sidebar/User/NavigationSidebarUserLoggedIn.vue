<template>
  <DropdownMenu>
    <DropdownMenuTrigger class="flex w-full cursor-pointer items-center px-3 py-1.5 outline-none transition-colors hover:bg-sidebar-muted focus-visible:ring-2 focus-visible:ring-sidebar-ring data-[state=open]:bg-sidebar-muted group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
      <NavigationSidebarUserProfile :user="user" :expanded="expanded">
        <LucideChevronsUpDown :size="14" class="shrink-0 text-sidebar-muted-foreground" aria-hidden="true" />
      </NavigationSidebarUserProfile>
    </DropdownMenuTrigger>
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

const app = useNuxtApp();

const { $api } = useNuxtApp();
const authRep = authRepository($api);
const session = useSessionStore();
const store = useUserStore();

const logout = async () => {
  try {
    await authRep.logout();
    session.setSession(null);
    store.setUser(null);
    toast.success("Logout success");
    await app.callHook("auth:logout");
  } catch (e) {
    toast.error("Logout failed");
  }
};
</script>

<style lang="scss" scoped></style>
