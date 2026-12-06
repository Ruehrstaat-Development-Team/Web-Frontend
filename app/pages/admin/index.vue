<template>
  <PageHeader :page-title="$ts('title')" :label="$ts('label')" label-code="ADMIN" :description="$ts('description')">
    <template #readout>
      <div class="flex gap-8">
        <HudStat :label="$ts('stat-operators')" :value="users ? users.length : '—'" size="lg" tone="highlight" align="end" />
        <HudStat :label="$ts('stat-admins')" :value="users ? stats.admins : '—'" size="lg" align="end" />
        <HudStat :label="$ts('stat-banned')" :value="users ? stats.banned : '—'" size="lg" :tone="stats.banned ? 'destructive' : 'default'" align="end" />
      </div>
    </template>
    <template #buttons>
      <Button variant="primary" @click="openCreate">
        <LucideUserPlus />
        {{ $t("create") }}
      </Button>
    </template>
  </PageHeader>

  <PageContent class="pb-16">
    <HudPanel :title="$ts('directory')" :icon="LucideUsers" rail>
      <div class="mb-4 flex flex-wrap items-center gap-2">
        <div class="relative min-w-48 flex-1 sm:max-w-sm">
          <LucideSearch class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input v-model="search" type="search" :placeholder="$ts('search')" :aria-label="$ts('search')" class="pl-9" />
        </div>
        <Select v-model="sortBy">
          <SelectTrigger class="w-48" :aria-label="$ts('sort.label')">
            <LucideArrowDownUp class="text-muted-foreground" aria-hidden="true" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem v-for="option in SORT_OPTIONS" :key="option" :value="option">{{ $t(`sort.${option}`) }}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <HudAlert v-if="error" variant="error" :title="$ts('load-failed')">
        {{ message(error) }}
        <Button variant="tertiary" size="sm" class="ml-1 px-0" @click="refresh()">{{ $t("retry") }}</Button>
      </HudAlert>

      <ul v-else-if="!users" class="grid gap-2" aria-hidden="true">
        <li v-for="n in 5" :key="n" class="flex items-center gap-4 bg-muted/40 p-4">
          <Skeleton class="size-12 shrink-0 rounded-none" />
          <div class="grid flex-1 gap-2">
            <Skeleton class="h-4 w-1/4 rounded-none" />
            <Skeleton class="h-3 w-1/2 rounded-none" />
          </div>
        </li>
      </ul>

      <template v-else>
        <HudAlert v-if="users.length >= API_USER_LIMIT" variant="warning" class="mb-4">{{ $t("limit-hint", { limit: API_USER_LIMIT }) }}</HudAlert>
        <p class="sr-only" role="status">{{ $t("results", { count: filtered.length }) }}</p>
        <ul v-if="filtered.length" class="grid gap-2">
          <AdminUserRow
            v-for="entry in filtered"
            :key="entry.id"
            :user="entry"
            :self="entry.id === user?.id"
            @edit="openEdit(entry)"
            @toggle-admin="confirmToggleAdmin(entry)"
            @toggle-editor="confirmToggleEditor(entry)"
            @toggle-ban="confirmToggleBan(entry)"
            @remove-totp="confirmRemoveTotp(entry)"
          />
        </ul>
        <p v-else class="py-8 text-center text-sm text-muted-foreground">{{ $t(search ? "no-match" : "empty") }}</p>
      </template>
    </HudPanel>
  </PageContent>

  <Dialog v-model:open="formOpen">
    <DialogContent class="max-w-xl">
      <DialogHeader>
        <HudSectionLabel :code="editTarget ? 'EDIT' : 'NEW'">{{ $t("label") }}</HudSectionLabel>
        <DialogTitle>{{ editTarget ? $t("edit-title", { name: editTarget.cmdrName }) : $t("create") }}</DialogTitle>
        <DialogDescription>{{ $t(editTarget ? "edit-description" : "create-description") }}</DialogDescription>
      </DialogHeader>
      <AdminUserForm :target="editTarget" @cancel="formOpen = false" @saved="onSaved" />
    </DialogContent>
  </Dialog>

  <AdminConfirmDialog v-model="confirmRequest" />
</template>

<script lang="ts" setup>
import { LucideUsers } from "@lucide/vue";
import { toast } from "vue-sonner";
import type { ConfirmRequest } from "~/components/Admin/AdminConfirmDialog.vue";

definePageMeta({ middleware: ["admin"] });

/** `GET /users/admin/` returns at most this many users and has no paging. */
const API_USER_LIMIT = 50;

const { $api } = useNuxtApp();
const { $ts } = useI18n();
const userApi = userRepository($api);
const { user, reloadUser } = useAuth();
const { run } = useFreshAction();
const { message } = useApiError();

useHead({ title: () => `${$ts("title")} | Ruehrstaat Squadron` });

const { data: users, error, refresh } = useAsyncData("admin-users", () => userApi.getAllUsers(), { lazy: true, default: () => null });

const search = ref("");
const SORT_OPTIONS = ["name", "rank"] as const;
const sortBy = ref<(typeof SORT_OPTIONS)[number]>("name");
const filtered = computed(() => {
  const query = search.value.trim().toLowerCase();
  const byName = (a: User, b: User) => a.cmdrName.localeCompare(b.cmdrName);
  return [...(users.value ?? [])]
    .filter((entry) => !query || [entry.cmdrName, entry.nickname, entry.email].some((value) => value.toLowerCase().includes(query)))
    .sort(sortBy.value === "rank" ? (a, b) => compareSquadronRank(a.squadronRank, b.squadronRank) || byName(a, b) : byName);
});
const stats = computed(() => ({
  admins: (users.value ?? []).filter((entry) => entry.isAdmin).length,
  banned: (users.value ?? []).filter((entry) => entry.isBanned).length,
}));

// --- Create / edit --------------------------------------------------------------------
const formOpen = ref(false);
const editTarget = ref<User | null>(null);

function openCreate() {
  editTarget.value = null;
  formOpen.value = true;
}

function openEdit(target: User) {
  editTarget.value = target;
  formOpen.value = true;
}

async function onSaved(saved: { id?: string; cmdrName: string }, created: boolean) {
  formOpen.value = false;
  toast.success($ts(created ? "toast.created" : "toast.saved", { name: saved.cmdrName }));
  await afterChange(saved.id);
}

/** Reload the directory, and the own session user when the admin changed themselves. */
async function afterChange(targetId?: string) {
  await refresh();
  if (targetId && targetId === user.value?.id) await reloadUser();
}

// --- Confirmed actions ----------------------------------------------------------------
const confirmRequest = ref<ConfirmRequest | null>(null);

/** Runs a fresh-session action; false when the user cancelled the re-authentication. */
async function perform(target: User, action: () => Promise<unknown>, toastKey: string): Promise<boolean> {
  if ((await run(action)) === undefined) return false;
  toast.success($ts(toastKey, { name: target.cmdrName }));
  await afterChange(target.id);
  return true;
}

function confirmToggleAdmin(target: User) {
  const grant = !target.isAdmin;
  confirmRequest.value = {
    title: $ts(grant ? "confirm.make-admin-title" : "confirm.revoke-admin-title", { name: target.cmdrName }),
    description: $ts(grant ? "confirm.make-admin-description" : "confirm.revoke-admin-description"),
    confirmLabel: $ts(grant ? "action.make-admin" : "action.revoke-admin"),
    destructive: !grant,
    action: () => perform(target, () => userApi.editUser(target.id, { isAdmin: grant }), grant ? "toast.made-admin" : "toast.revoked-admin"),
  };
}

function confirmToggleEditor(target: User) {
  const grant = !target.isEditor;
  confirmRequest.value = {
    title: $ts(grant ? "confirm.make-editor-title" : "confirm.revoke-editor-title", { name: target.cmdrName }),
    description: $ts(grant ? "confirm.make-editor-description" : "confirm.revoke-editor-description"),
    confirmLabel: $ts(grant ? "action.make-editor" : "action.revoke-editor"),
    destructive: !grant,
    action: () => perform(target, () => userApi.editUser(target.id, { isEditor: grant }), grant ? "toast.made-editor" : "toast.revoked-editor"),
  };
}
function confirmToggleBan(target: User) {
  const ban = !target.isBanned;
  confirmRequest.value = {
    title: $ts(ban ? "confirm.ban-title" : "confirm.unban-title", { name: target.cmdrName }),
    description: $ts(ban ? "confirm.ban-description" : "confirm.unban-description"),
    confirmLabel: $ts(ban ? "action.ban" : "action.unban"),
    destructive: ban,
    action: () => perform(target, () => userApi.editUser(target.id, { isBanned: ban }), ban ? "toast.banned" : "toast.unbanned"),
  };
}

function confirmRemoveTotp(target: User) {
  confirmRequest.value = {
    title: $ts("confirm.remove-totp-title", { name: target.cmdrName }),
    description: $ts("confirm.remove-totp-description"),
    confirmLabel: $ts("action.remove-totp"),
    destructive: true,
    action: () => perform(target, () => userApi.removeTotp(target.id), "toast.totp-removed"),
  };
}
</script>
