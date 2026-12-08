<template>
  <HudPanel :title="$ts('profile.title')" :icon="LucideIdCard" rail>
    <form class="grid gap-4" novalidate @submit="onSubmit">
      <p class="text-sm text-muted-foreground">{{ $t("profile.description") }}</p>
      <DefaultLabeledInput :label="$ts('profile.cmdr-name')" name="cmdrName" v-slot="field">
        <Input autocomplete="off" spellcheck="false" v-bind="field" />
      </DefaultLabeledInput>

      <!-- The desktop app sends the journals of these commanders with this account as well. -->
      <fieldset id="other-commanders" class="mb-2 grid scroll-mt-24 gap-2">
        <legend class="mb-2 text-sm leading-none font-medium">{{ $t("profile.alt-title") }}</legend>
        <p class="text-xs text-muted-foreground">{{ $t("profile.alt-description") }}</p>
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
      </fieldset>

      <DefaultLabeledInput :label="$ts('profile.nickname')" name="nickname" v-slot="field">
        <Input autocomplete="nickname" v-bind="field" />
      </DefaultLabeledInput>
      <HudAlert v-if="formError" variant="error">{{ formError }}</HudAlert>
      <div class="flex justify-end">
        <Button type="submit" variant="primary" :disabled="busy || !form.meta.value.dirty">
          <LucideLoaderCircle v-if="busy" class="animate-spin" />
          {{ $t("common.save") }}
        </Button>
      </div>
    </form>
  </HudPanel>
</template>

<script lang="ts" setup>
import { LucideIdCard } from "@lucide/vue";
import { toast } from "vue-sonner";
import { z } from "zod";

const props = defineProps<{ user: User }>();

/** As many as the API takes (entities.MaxAltCmdrNames). */
const MAX_ALTS = 10;

type InputRef = { $el?: HTMLElement } | HTMLElement | null;

const { $api } = useNuxtApp();
const { $ts } = useI18n();
const { reloadUser } = useAuth();
const userApi = userRepository($api);
const { message } = useApiError();
const validators = useValidators();

const busy = ref(false);
const formError = ref<string | null>(null);

function profileValues(user: User) {
  return { cmdrName: user.cmdrName, nickname: user.nickname, altCmdrNames: [...(user.altCmdrNames ?? [])] };
}

const form = useForm({
  validationSchema: computed(() =>
    toTypedSchema(
      z.object({
        cmdrName: validators.required(),
        nickname: validators.required(),
        altCmdrNames: z.array(z.string().trim().max(64, $ts("profile.alt-too-long"))).max(MAX_ALTS),
      })
    )
  ),
  initialValues: profileValues(props.user),
});

const { fields: altFields, push, remove } = useFieldArray<string>("altCmdrNames");
const altInputs = ref<InputRef[]>([]);

function altName(index: number) {
  return altFields.value[index]?.value?.trim() || $ts("profile.alt-name", { number: index + 1 });
}

async function addAlt() {
  push("");
  await nextTick();
  const input = altInputs.value[altFields.value.length - 1];
  const element = input instanceof HTMLElement ? input : input?.$el;
  element?.focus();
}

const onSubmit = form.handleSubmit(async (values) => {
  busy.value = true;
  formError.value = null;
  try {
    await userApi.editUser(props.user.id, { ...values, altCmdrNames: values.altCmdrNames.filter(Boolean) });
    const user = await reloadUser();
    form.resetForm({ values: profileValues(user) });
    toast.success($ts("profile.saved"));
  } catch (error) {
    formError.value = message(error);
  } finally {
    busy.value = false;
  }
});
</script>
