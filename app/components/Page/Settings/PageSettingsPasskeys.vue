<template>
  <PageSettingsRow v-model:open="open" :label="$ts('passkeys.title')">
    <span v-if="passkeys.length" class="text-foreground">{{ list.format(passkeys.map((passkey) => passkey.displayName)) }}</span>
    <span v-else-if="loaded">{{ $t("passkeys.summary-none") }}</span>
    <template v-if="!open" #action>
      <Button type="button" variant="outline" size="sm" :aria-expanded="open" @click="open = true">
        {{ $t(passkeys.length ? "passkeys.manage" : "passkeys.add") }}
      </Button>
    </template>
    <template #editor>
      <p class="max-w-prose text-sm text-muted-foreground">{{ $t("passkeys.description") }}</p>
      <HudAlert v-if="!supported" variant="warning">{{ $t("passkeys.unsupported") }}</HudAlert>

      <ul v-if="passkeys.length" class="max-w-md divide-y divide-border border-y border-border">
        <li v-for="{ displayName: name, disabled } in passkeys" :key="name" class="flex min-h-12 items-center gap-3 py-2">
          <LucideFingerprint class="size-4 shrink-0 text-highlight" aria-hidden="true" />
          <span class="min-w-0 flex-1 truncate">{{ name }}</span>
          <Badge v-if="disabled" variant="destructive">{{ $t("passkeys.disabled") }}</Badge>
          <template v-if="confirming === name">
            <Button type="button" size="sm" variant="ghost" @click="confirming = null">{{ $t("common.cancel") }}</Button>
            <Button type="button" size="sm" variant="destructive" :disabled="!!busy" @click="remove(name)">
              <LucideLoaderCircle v-if="busy === name" class="animate-spin" />
              {{ $t("passkeys.remove-confirm") }}
            </Button>
          </template>
          <Button v-else type="button" size="sm" variant="ghost" :aria-label="$ts('passkeys.remove', { name })" @click="confirming = name">
            <LucideTrash2 />
          </Button>
        </li>
      </ul>

      <form v-if="supported" class="grid max-w-md gap-2" novalidate @submit.prevent="add">
        <Label for="passkey-name">{{ $t("passkeys.name") }}</Label>
        <div class="flex gap-2">
          <Input id="passkey-name" v-model="newName" :placeholder="$ts('passkeys.name-placeholder')" maxlength="64" autocomplete="off" />
          <Button type="submit" variant="secondary" :disabled="!!busy || !newName.trim()">
            <LucideLoaderCircle v-if="busy === 'add'" class="animate-spin" />
            <LucidePlus v-else />
            {{ $t("passkeys.add") }}
          </Button>
        </div>
      </form>
      <HudAlert v-if="error" variant="error">{{ error }}</HudAlert>
      <div class="flex max-w-md justify-end">
        <Button type="button" variant="outline" @click="open = false">{{ $t("common.close") }}</Button>
      </div>
    </template>
  </PageSettingsRow>
  <p v-if="error && !open" class="px-6 pb-3 text-sm text-destructive" role="alert">{{ error }}</p>
</template>

<script lang="ts" setup>
// Several rows, no single root: the page's `user` prop isn't needed here.
defineOptions({ inheritAttrs: false });
import { browserSupportsWebAuthn, startRegistration } from "@simplewebauthn/browser";
import { toast } from "vue-sonner";

const { $api } = useNuxtApp();
const { $ts, $getLocale } = useI18n();
const { run } = useFreshAction();
const userApi = userRepository($api);
const { message } = useApiError();

const supported = browserSupportsWebAuthn();
const busy = ref<false | "add" | string>(false);
const error = ref<string | null>(null);
const newName = ref("");
const confirming = ref<string | null>(null);
const open = ref(false);
const list = computed(() => new Intl.ListFormat($getLocale(), { style: "short", type: "unit" }));

watch(open, (value) => {
  if (value) return;
  confirming.value = null;
  newName.value = "";
});

const { data, status, refresh } = useAsyncData("settings-passkeys", () => userApi.getPasskeys(), { default: () => [] as Passkey[] });
const passkeys = computed(() => data.value ?? []);
const loaded = computed(() => status.value === "success");

watch(
  () => status.value,
  (value) => {
    if (value === "error") error.value = $ts("passkeys.load-failed");
  }
);

async function add() {
  const name = newName.value.trim();
  busy.value = "add";
  error.value = null;
  try {
    const done = await run(async () => {
      const { state, options } = await userApi.beginPasskeyRegistration(name);
      const credential = await startRegistration({ optionsJSON: options.publicKey });
      return userApi.finishPasskeyRegistration(state, credential);
    });
    if (!done) return;
    newName.value = "";
    await refresh();
    toast.success($ts("passkeys.added", { name }));
  } catch (err) {
    // NotAllowedError: the browser prompt was dismissed or timed out. InvalidStateError: the
    // authenticator already holds one of this account's passkeys; A1019 also covers a failed check.
    if (err instanceof Error && err.name === "NotAllowedError") return;
    error.value = (err instanceof Error && err.name === "InvalidStateError") || isApiError(err, ApiErrorCode.InvalidFido2Ceremony) ? $ts("passkeys.already-registered") : message(err);
  } finally {
    busy.value = false;
  }
}

async function remove(name: string) {
  busy.value = name;
  error.value = null;
  try {
    const done = await run(() => userApi.removePasskey(name));
    if (!done) return;
    confirming.value = null;
    await refresh();
    toast.success($ts("passkeys.removed", { name }));
  } catch (err) {
    error.value = message(err);
  } finally {
    busy.value = false;
  }
}
</script>
