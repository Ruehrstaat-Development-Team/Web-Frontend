<template>
  <form class="grid gap-4" novalidate @submit="onSubmit">
    <div class="grid gap-4 sm:grid-cols-2">
      <DefaultLabeledInput :label="$ts('form.cmdr-name')" name="cmdrName" v-slot="field">
        <Input autocomplete="off" spellcheck="false" v-bind="field" />
      </DefaultLabeledInput>
      <DefaultLabeledInput :label="$ts('form.nickname')" name="nickname" v-slot="field">
        <Input autocomplete="off" v-bind="field" />
      </DefaultLabeledInput>
    </div>
    <DefaultLabeledInput :label="$ts('form.email')" name="email" v-slot="field">
      <Input type="email" autocomplete="off" inputmode="email" v-bind="field" />
    </DefaultLabeledInput>
    <FormField v-if="target" v-slot="{ componentField }" name="squadronRank">
      <FormItem>
        <FormLabel>{{ $t("form.rank") }}</FormLabel>
        <Select v-bind="componentField">
          <FormControl>
            <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
          </FormControl>
          <SelectContent>
            <SelectItem v-for="rank in SQUADRON_RANK_ORDER" :key="rank" :value="rank">{{ $t(`ranks.${rank}`) }}</SelectItem>
          </SelectContent>
        </Select>
        <FormDescription>{{ $t("form.rank-hint") }}</FormDescription>
        <FormMessage />
      </FormItem>
    </FormField>

    <template v-if="!target">
      <DefaultLabeledInput :label="$ts('form.password')" name="password" v-slot="field">
        <Input type="password" autocomplete="new-password" v-bind="field" />
      </DefaultLabeledInput>
      <FormPasswordChecklist :password="form.values.password" class="-mt-1" />
      <button
        type="button"
        role="switch"
        :aria-checked="!!form.values.isAdmin"
        class="flex cursor-pointer items-center justify-between gap-4 border border-border px-4 py-3 text-left transition-colors hover:border-primary/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        @click="form.setFieldValue('isAdmin', !form.values.isAdmin)"
      >
        <span>
          <span class="block text-sm font-medium">{{ $t("form.is-admin") }}</span>
          <span class="block text-xs text-muted-foreground">{{ $t("form.is-admin-hint") }}</span>
        </span>
        <span :class="['relative h-5 w-9 shrink-0 border transition-colors', form.values.isAdmin ? 'border-primary bg-primary/30' : 'border-border bg-muted']" aria-hidden="true">
          <span :class="['absolute top-0.5 size-3.5 transition-all', form.values.isAdmin ? 'left-[1.1rem] bg-highlight' : 'left-0.5 bg-muted-foreground']" />
        </span>
      </button>
      <p class="text-xs text-muted-foreground">{{ $t(form.values.isAdmin ? "form.activation-admin" : "form.activation-mail") }}</p>
    </template>

    <HudAlert v-if="formError" variant="error">{{ formError }}</HudAlert>
    <div class="flex flex-wrap justify-end gap-2">
      <Button type="button" variant="ghost" :disabled="busy" @click="$emit('cancel')">{{ $t("common.cancel") }}</Button>
      <Button type="submit" variant="primary" :disabled="busy">
        <LucideLoaderCircle v-if="busy" class="animate-spin" />
        {{ target ? $t("common.save") : $t("form.create") }}
      </Button>
    </div>
  </form>
</template>

<script lang="ts" setup>
import { z } from "zod";

// Create a user (no `target`) or edit one's names, email and squadron rank. Both need a fresh admin session.
const props = defineProps<{ target?: User | null }>();
const emit = defineEmits<{ cancel: []; saved: [user: { id?: string; cmdrName: string }, created: boolean] }>();

const { $api } = useNuxtApp();
const userApi = userRepository($api);
const { run } = useFreshAction();
const { message } = useApiError();
const validators = useValidators();

const busy = ref(false);
const formError = ref<string | null>(null);

const form = useForm({
  validationSchema: computed(() =>
    toTypedSchema(
      z.object({
        cmdrName: validators.required(),
        nickname: validators.required(),
        email: validators.email(),
        password: props.target ? z.string().optional() : validators.newPassword(),
        isAdmin: z.boolean().optional(),
        squadronRank: z.enum(SQUADRON_RANK_ORDER as [SquadronRank, ...SquadronRank[]]).optional(),
      })
    )
  ),
  initialValues: props.target ? { cmdrName: props.target.cmdrName, nickname: props.target.nickname, email: props.target.email, squadronRank: props.target.squadronRank } : { isAdmin: false },
});

/** Only the fields that changed: the API treats every field it gets as an edit. */
function changes(values: { cmdrName: string; nickname: string; email: string; squadronRank?: SquadronRank }, target: User): EditUserBody {
  const body: EditUserBody = {};
  if (values.squadronRank && values.squadronRank !== target.squadronRank) body.squadronRank = values.squadronRank;
  if (values.cmdrName !== target.cmdrName) body.cmdrName = values.cmdrName;
  if (values.nickname !== target.nickname) body.nickname = values.nickname;
  if (values.email.toLowerCase() !== target.email.toLowerCase()) body.email = values.email;
  return body;
}

const onSubmit = form.handleSubmit(async (values) => {
  busy.value = true;
  formError.value = null;
  try {
    const target = props.target;
    if (target) {
      const body = changes(values, target);
      if (!Object.keys(body).length) return emit("cancel");
      if ((await run(() => userApi.editUser(target.id, body))) === undefined) return;
      emit("saved", { id: target.id, cmdrName: values.cmdrName }, false);
    } else {
      const created = await run(() => userApi.createUser({ cmdrName: values.cmdrName, nickname: values.nickname, email: values.email, password: values.password ?? "", isAdmin: !!values.isAdmin }));
      if (created === undefined) return;
      emit("saved", { id: created.id, cmdrName: created.cmdrName }, true);
    }
  } catch (error) {
    if (isApiError(error, ApiErrorCode.EmailTaken, ApiErrorCode.InvalidEmail)) form.setFieldError("email", message(error));
    else if (isApiError(error, ApiErrorCode.PasswordTooWeak)) form.setFieldError("password", message(error));
    else formError.value = message(error);
  } finally {
    busy.value = false;
  }
});
</script>
