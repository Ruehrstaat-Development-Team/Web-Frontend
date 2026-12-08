<template>
  <PageSettingsRow v-model:open="open" :label="$ts('profile.cmdr-name')">
    <span class="font-headline text-base font-semibold text-foreground">{{ user.cmdrName }}</span>
    <template v-if="!open" #action>
      <Button type="button" variant="outline" size="sm" :aria-expanded="open" @click="open = true">{{ $t("common.edit") }}</Button>
    </template>
    <template #editor>
      <form class="grid max-w-md gap-4" novalidate @submit="onSubmit">
        <p class="text-sm text-muted-foreground">{{ $t("profile.description") }}</p>
        <DefaultLabeledInput :label="$ts('profile.cmdr-name')" name="cmdrName" v-slot="field">
          <Input autocomplete="off" spellcheck="false" maxlength="255" v-bind="field" />
        </DefaultLabeledInput>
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

const { $api } = useNuxtApp();
const { $ts } = useI18n();
const { reloadUser } = useAuth();
const userApi = userRepository($api);
const { message } = useApiError();
const validators = useValidators();

const open = ref(false);
const busy = ref(false);
const formError = ref<string | null>(null);

const form = useForm({
  validationSchema: computed(() => toTypedSchema(z.object({ cmdrName: validators.required() }))),
  initialValues: { cmdrName: props.user.cmdrName },
});

// Every opening starts from the saved name.
watch(open, (value) => {
  if (!value) return;
  formError.value = null;
  form.resetForm({ values: { cmdrName: props.user.cmdrName } });
});

const onSubmit = form.handleSubmit(async ({ cmdrName }) => {
  busy.value = true;
  formError.value = null;
  try {
    await userApi.editUser(props.user.id, { cmdrName: cmdrName.trim() });
    await reloadUser();
    open.value = false;
    toast.success($ts("profile.saved"));
  } catch (error) {
    formError.value = message(error);
  } finally {
    busy.value = false;
  }
});
</script>
