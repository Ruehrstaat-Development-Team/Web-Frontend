<template>
  <article
    :class="['grid gap-4 bg-card p-4 hud-chamfer-sm sm:p-5', blocked ? 'shadow-[inset_2px_0_0_var(--destructive)]' : included ? 'shadow-[inset_2px_0_0_var(--primary)]' : 'opacity-75']"
    :aria-labelledby="`import-${draft.id}-title`"
  >
    <header class="flex flex-wrap items-start gap-3">
      <input
        :id="`import-${draft.id}-include`"
        v-model="include"
        type="checkbox"
        class="mt-1.5 size-4 shrink-0 accent-primary disabled:cursor-not-allowed"
        :disabled="blocked || disabled"
        :aria-label="$ts('card.include', { title: draft.title || draft.source })"
      />
      <div class="min-w-0 flex-1">
        <h3 :id="`import-${draft.id}-title`" class="truncate font-headline text-base font-semibold">{{ draft.title || $t("card.untitled") }}</h3>
        <p class="hud-readout flex min-w-0 items-center gap-1.5 text-[0.6875rem] text-muted-foreground">
          <component :is="draft.source.toLowerCase().includes('.json') ? LucideBraces : LucideFileText" class="size-3 shrink-0" aria-hidden="true" />
          <span class="truncate">{{ draft.source }}</span>
          <span aria-hidden="true">·</span>
          <span class="shrink-0">{{ countsLine }}</span>
        </p>
      </div>
      <div class="flex shrink-0 items-center gap-1">
        <Button variant="secondary" size="sm" :disabled="blocked && !hasBlocks" @click="$emit('preview')">
          <LucideEye aria-hidden="true" />
          {{ $t("card.preview") }}
        </Button>
        <Button variant="ghost" size="icon" class="size-8" :disabled="disabled" :aria-label="$ts('card.remove', { title: draft.title || draft.source })" @click="$emit('remove')">
          <LucideX />
        </Button>
      </div>
    </header>

    <div class="grid gap-3 sm:grid-cols-2">
      <div class="grid gap-1.5 sm:col-span-2">
        <Label :for="`import-${draft.id}-title-input`">{{ $t("information.form.title") }}</Label>
        <Input :id="`import-${draft.id}-title-input`" v-model="draft.title" autocomplete="off" :disabled="disabled" :aria-invalid="hasIssue('title-missing', 'title-too-long') || undefined" />
      </div>
      <div class="grid gap-1.5">
        <Label :for="`import-${draft.id}-category`">{{ $t("information.form.category") }}</Label>
        <Select v-model="draft.category" :disabled="disabled">
          <SelectTrigger :id="`import-${draft.id}-category`" class="w-full" :aria-invalid="hasIssue('category-missing', 'category-invalid') || undefined">
            <SelectValue :placeholder="$ts('card.choose-category')" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem v-for="entry in INFO_CATEGORIES" :key="entry.key" :value="entry.key">
              <component :is="entry.icon" class="text-muted-foreground" aria-hidden="true" />
              {{ $t(`info-category.${entry.key}`) }}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div class="grid gap-1.5">
        <Label :for="`import-${draft.id}-visibility`">{{ $t("information.form.visibility") }}</Label>
        <Select v-model="draft.visibility" :disabled="disabled">
          <SelectTrigger :id="`import-${draft.id}-visibility`" class="w-full" :aria-invalid="hasIssue('visibility-invalid') || undefined">
            <SelectValue :placeholder="$ts('card.choose-visibility')" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem v-for="visibility in INFO_VISIBILITIES" :key="visibility" :value="visibility">{{ $t(`info-visibility.${visibility}`) }}</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div class="grid gap-1.5 sm:col-span-2">
        <Label :for="`import-${draft.id}-summary`">{{ $t("information.form.summary") }}</Label>
        <textarea :id="`import-${draft.id}-summary`" v-model="draft.summary" rows="2" :disabled="disabled" :class="TEXTAREA_CLASS" :aria-invalid="hasIssue('summary-too-long') || undefined" />
      </div>
    </div>

    <ul v-if="issues.length" class="grid gap-1.5 text-sm" :aria-label="$ts('card.issues')">
      <li v-for="(issue, index) in shownIssues" :key="index" class="flex items-start gap-2">
        <LucideCircleX v-if="issue.level === 'error'" class="mt-0.5 size-4 shrink-0 text-destructive" :aria-label="$ts('card.error')" />
        <LucideTriangleAlert v-else class="mt-0.5 size-4 shrink-0 text-warning" :aria-label="$ts('card.warning')" />
        <span :class="issue.level === 'error' ? 'text-foreground' : 'text-muted-foreground'">{{ $t(`issue.${issue.code}`, issue.params ?? {}) }}</span>
      </li>
      <li v-if="issues.length > shownIssues.length || allIssues">
        <Button variant="tertiary" size="sm" class="px-0" @click="allIssues = !allIssues">
          {{ allIssues ? $t("card.fewer-issues") : $t("card.all-issues", { count: issues.length }) }}
        </Button>
      </li>
    </ul>
  </article>
</template>

<script lang="ts" setup>
import { LucideBraces, LucideCircleX, LucideEye, LucideFileText } from "@lucide/vue";
import type { InfoImportDraft, InfoImportIssue } from "~/utils/infoImport";

// One document read from a file: its fields can be corrected here before it is imported.
// The page owns the draft; the fields here change it in place.
const props = defineProps<{ draft: InfoImportDraft & { skip: boolean }; issues: InfoImportIssue[]; disabled?: boolean }>();
defineEmits<{ preview: []; remove: [] }>();

const { $ts, $tc } = useI18n();

const blocked = computed(() => props.issues.some((issue) => issue.level === "error"));
const included = computed(() => !blocked.value && !props.draft.skip);
const include = computed({
  get: () => included.value,
  set: (value: boolean) => (props.draft.skip = !value),
});
const hasBlocks = computed(() => props.draft.blocks.length > 0);

const countsLine = computed(() => {
  const counts = infoImportCounts(props.draft.blocks);
  return [$tc("card.chapters", counts.chapters), $tc("card.texts", counts.texts), $tc("card.images", counts.images)].join(" · ");
});

// Errors first. Long lists stay short until asked.
const allIssues = ref(false);
const sortedIssues = computed(() => [...props.issues].sort((a, b) => (a.level === b.level ? 0 : a.level === "error" ? -1 : 1)));
const shownIssues = computed(() => (allIssues.value ? sortedIssues.value : sortedIssues.value.slice(0, 5)));

function hasIssue(...codes: string[]) {
  return props.issues.some((issue) => codes.includes(issue.code));
}
</script>
