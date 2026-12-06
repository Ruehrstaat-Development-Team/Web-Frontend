<template>
  <HudPanel :title="$ts('profile.title')" :icon="LucideIdCard" rail>
    <form class="grid gap-4" novalidate @submit="onSubmit">
      <p class="text-sm text-muted-foreground">{{ $t("profile.description") }}</p>
      <DefaultLabeledInput :label="$ts('profile.cmdr-name')" name="cmdrName" v-slot="field">
        <Input autocomplete="off" spellcheck="false" v-bind="field" />
      </DefaultLabeledInput>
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

const { $api } = useNuxtApp();
const { $ts } = useI18n();
const { reloadUser } = useAuth();
const userApi = userRepository($api);
const { message } = useApiError();
const validators = useValidators();

const busy = ref(false);
const formError = ref<string | null>(null);

const form = useForm({
  validationSchema: computed(() => toTypedSchema(z.object({ cmdrName: validators.required(), nickname: validators.required() }))),
  initialValues: { cmdrName: props.user.cmdrName, nickname: props.user.nickname },
});

const onSubmit = form.handleSubmit(async (values) => {
  busy.value = true;
  formError.value = null;
  try {
    await userApi.editUser(props.user.id, values);
    const user = await reloadUser();
    form.resetForm({ values: { cmdrName: user.cmdrName, nickname: user.nickname } });
    toast.success($ts("profile.saved"));
  } catch (error) {
    formError.value = message(error);
  } finally {
    busy.value = false;
  }
});
</script>
