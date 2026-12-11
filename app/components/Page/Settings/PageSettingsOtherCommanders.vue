<template>
  <!-- The desktop app sends the journals of these commanders with this account as well. -->
  <PageSettingsRow id="other-commanders" v-model:open="open" :label="$ts('profile.alt-title')">
    <span v-if="names.length" class="text-foreground">{{ list.format(names) }}</span>
    <span v-else>{{ $t("profile.alt-none") }}</span>
    <template v-if="!open" #action>
      <Button type="button" variant="outline" size="sm" :aria-expanded="open" @click="open = true">
        {{ $t(names.length ? "common.edit" : "profile.alt-add") }}
      </Button>
    </template>
    <template #editor>
      <form class="grid max-w-md gap-3" novalidate @submit="onSubmit">
        <p class="text-sm text-muted-foreground">{{ $t("profile.alt-description") }}</p>
        <ul v-if="altFields.length" class="grid gap-2">
          <li v-for="(entry, index) in altFields" :key="entry.key">
            <FormField v-slot="{ componentField }" :name="`altCmdrNames[${index}]`">
              <FormItem class="mb-0 space-y-1">
                <div class="flex gap-2">
                  <FormControl>
                    <Input
                      :ref="(el) => (altInputs[index] = el as InputRef)"
                      autocomplete="off"
                      spellcheck="false"
                      maxlength="64"
                      :aria-label="$ts('profile.alt-name', { number: index + 1 })"
                      v-bind="componentField"
                    />
                  </FormControl>
                  <Button type="button" variant="ghost" size="icon" class="shrink-0" :aria-label="$ts('profile.alt-remove', { name: altName(index) })" @click="remove(index)">
                    <LucideX />
                  </Button>
                </div>
                <FormMessage />
              </FormItem>
            </FormField>
          </li>
        </ul>
        <Button v-if="altFields.length < MAX_ALTS" type="button" variant="secondary" size="sm" class="justify-self-start" @click="addAlt">
          <LucidePlus />
          {{ $t("profile.alt-add") }}
        </Button>
        <p v-else class="text-xs text-muted-foreground">{{ $t("profile.alt-limit", { max: MAX_ALTS }) }}</p>
        <HudAlert v-if="formError" variant="error">{{ formError }}</HudAlert>
        <div class="flex justify-end gap-2">
          <Button type="button" variant="ghost" @click="open = false">{{ $t("common.cancel") }}</Button>
          <Button type="submit" variant="primary" :disabled="busy || !form.meta.value.dirty">
            <LucideLoaderCircle v-if="busy" class="animate-spin" />
            {{ $t("common.save") }}
          </Button>
        </div>
      </form>
    </template>
  </PageSettingsRow>
</template>

<script lang="ts" setup>
import { toast } from "vue-sonner";
import { z } from "zod";

const props = defineProps<{ user: User }>();

/** As many as the API takes (entities.MaxAltCmdrNames). */
const MAX_ALTS = 10;

type InputRef = { $el?: HTMLElement } | HTMLElement | null;

const { $api } = useNuxtApp();
const { $ts, $getLocale } = useI18n();
const { reloadUser } = useAuth();
const route = useRoute();
const userApi = userRepository($api);
const { message } = useApiError();

const open = ref(false);
const busy = ref(false);
const formError = ref<string | null>(null);

const names = computed(() => props.user.altCmdrNames ?? []);
const list = computed(() => new Intl.ListFormat($getLocale(), { style: "short", type: "unit" }));

const form = useForm({
  validationSchema: computed(() => toTypedSchema(z.object({ altCmdrNames: z.array(z.string().trim().max(64, $ts("profile.alt-too-long"))).max(MAX_ALTS) }))),
  initialValues: { altCmdrNames: [...names.value] },
});

const { fields: altFields, push, remove } = useFieldArray<string>("altCmdrNames");
const altInputs = ref<InputRef[]>([]);

function altName(index: number) {
  return altFields.value[index]?.value?.trim() || $ts("profile.alt-name", { number: index + 1 });
}

function focusAlt(index: number) {
  const input = altInputs.value[index];
  const element = input instanceof HTMLElement ? input : input?.$el;
  element?.focus();
}

async function addAlt() {
  push("");
  await nextTick();
  focusAlt(altFields.value.length - 1);
}

// Every opening starts from the saved list; with none saved yet, with one empty line to fill.
watch(open, async (value) => {
  if (!value) return;
  formError.value = null;
  form.resetForm({ values: { altCmdrNames: [...names.value] } });
  if (!names.value.length) {
    push("");
    await nextTick();
    await nextTick();
    focusAlt(0);
  }
});

// The desktop app links here when it holds back a commander: open the list right away.
watch(
  () => route.hash,
  (hash) => {
    if (hash !== "#other-commanders") return;
    open.value = true;
    // The router looked for the row before the page had rendered it.
    nextTick(() => document.getElementById("other-commanders")?.scrollIntoView({ block: "start" }));
  },
  { immediate: true }
);

const onSubmit = form.handleSubmit(async (values) => {
  busy.value = true;
  formError.value = null;
  try {
    await userApi.editUser(props.user.id, { altCmdrNames: values.altCmdrNames.filter(Boolean) });
    await reloadUser();
    open.value = false;
    toast.success($ts("profile.alt-saved"));
  } catch (error) {
    formError.value = message(error);
  } finally {
    busy.value = false;
  }
});
</script>
