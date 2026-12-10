<template>
  <form class="grid gap-4" novalidate @submit="onSubmit">
    <DefaultLabeledInput :label="$ts('information.form.title')" name="title" v-slot="field">
      <Input autocomplete="off" maxlength="120" v-bind="field" />
    </DefaultLabeledInput>
    <FormField v-slot="{ componentField }" name="summary">
      <FormItem>
        <FormLabel>{{ $t("information.form.summary") }}</FormLabel>
        <FormControl>
          <textarea
            v-bind="componentField"
            rows="3"
            maxlength="300"
            class="w-full resize-y border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
          />
        </FormControl>
        <FormDescription>{{ $t("information.form.summary-hint") }}</FormDescription>
        <FormMessage />
      </FormItem>
    </FormField>
    <FormField v-slot="{ componentField }" name="category">
      <FormItem>
        <FormLabel>{{ $t("information.form.category") }}</FormLabel>
        <Select v-bind="componentField">
          <FormControl>
            <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
          </FormControl>
          <SelectContent>
            <SelectItem v-for="entry in INFO_CATEGORIES" :key="entry.key" :value="entry.key">
              <component :is="entry.icon" class="text-muted-foreground" aria-hidden="true" />
              {{ $t(`info-category.${entry.key}`) }}
            </SelectItem>
          </SelectContent>
        </Select>
        <FormMessage />
      </FormItem>
    </FormField>

    <fieldset class="grid gap-2">
      <legend class="hud-label mb-2 text-muted-foreground">{{ $t("information.form.visibility") }}</legend>
      <div class="grid gap-2 sm:grid-cols-3" role="radiogroup">
        <button
          v-for="visibility in INFO_VISIBILITIES"
          :key="visibility"
          type="button"
          role="radio"
          :aria-checked="form.values.visibility === visibility"
          :class="[
            'flex cursor-pointer flex-col items-start gap-1 border px-3 py-2.5 text-left transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
            form.values.visibility === visibility ? 'border-primary bg-primary/15' : 'border-border hover:border-primary/50',
          ]"
          @click="form.setFieldValue('visibility', visibility)"
        >
          <span :class="['text-sm font-medium', form.values.visibility === visibility && 'text-highlight']">{{ $t(`info-visibility.${visibility}`) }}</span>
          <span class="text-xs text-muted-foreground">{{ $t(`info-visibility.${visibility}-hint`) }}</span>
        </button>
      </div>
    </fieldset>

    <HudAlert v-if="formError" variant="error">{{ formError }}</HudAlert>
    <div class="flex flex-wrap justify-end gap-2">
      <Button type="button" variant="ghost" :disabled="busy" @click="$emit('cancel')">{{ $t("common.cancel") }}</Button>
      <Button type="submit" variant="primary" :disabled="busy">
        <LucideLoaderCircle v-if="busy" class="animate-spin" />
        {{ document ? $t("common.save") : $t("information.form.create") }}
      </Button>
    </div>
  </form>
</template>

<script lang="ts" setup>
import { z } from "zod";

// Create a document (no `document`) or edit its title, summary, category and visibility. Staff only.
const props = defineProps<{ document?: InfoDocumentSummary | null }>();
const emit = defineEmits<{ cancel: []; saved: [document: InfoDocument] }>();

const { $api } = useNuxtApp();
const { $ts } = useI18n();
const infoApi = informationRepository($api);
const { message } = useApiError();

const busy = ref(false);
const formError = ref<string | null>(null);

const categoryKeys = INFO_CATEGORIES.map((entry) => entry.key) as [InfoCategory, ...InfoCategory[]];
const form = useForm({
  validationSchema: toTypedSchema(
    z.object({
      title: z
        // A schema-level `error` also covers message-less checks like `.max(120)`, so limit it to a missing value.
        .string({ error: (issue) => (issue.code === "invalid_type" ? $ts("information.form.title-required") : undefined) })
        .trim()
        .min(1, $ts("information.form.title-required"))
        .max(120),
      summary: z.string().max(300).optional(),
      category: z.enum(categoryKeys),
      visibility: z.enum(INFO_VISIBILITIES as [InfoVisibility, ...InfoVisibility[]]),
    })
  ),
  initialValues: props.document
    ? { title: props.document.title, summary: props.document.summary, category: props.document.category, visibility: props.document.visibility }
    : { title: "", summary: "", category: "getting-started" as InfoCategory, visibility: "members" as InfoVisibility },
});

const onSubmit = form.handleSubmit(async (values) => {
  busy.value = true;
  formError.value = null;
  const body = { title: values.title, summary: values.summary?.trim() ?? "", category: values.category, visibility: values.visibility };
  try {
    const saved = props.document ? await infoApi.updateDocument(props.document.id, changes(body, props.document)) : await infoApi.createDocument(body);
    emit("saved", saved);
  } catch (error) {
    if (isApiError(error, "I1001")) form.setFieldError("title", message(error));
    else if (isApiError(error, "I1002")) form.setFieldError("summary", message(error));
    else formError.value = message(error);
  } finally {
    busy.value = false;
  }
});

/** Only the fields that changed. */
function changes(body: CreateInfoDocumentBody, current: InfoDocumentSummary): UpdateInfoDocumentBody {
  return Object.fromEntries(Object.entries(body).filter(([key, value]) => current[key as keyof CreateInfoDocumentBody] !== value));
}
</script>
