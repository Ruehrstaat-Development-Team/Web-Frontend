<template>
  <i18n-link
    :to="{ name: 'information-id', params: { id: document.id } }"
    class="group block h-full focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none"
  >
    <article class="relative flex h-full flex-col gap-3 bg-card p-5 transition-colors duration-200 hud-chamfer group-hover:bg-surface-bright">
      <div class="flex items-center gap-2">
        <span class="flex size-7 shrink-0 items-center justify-center bg-primary/12 text-highlight hud-chamfer-sm">
          <component :is="infoCategoryIcon(document.category)" class="size-3.5" aria-hidden="true" />
        </span>
        <span class="hud-label min-w-0 flex-1 truncate text-muted-foreground">{{ $t(`info-category.${document.category}`) }}</span>
        <InformationVisibilityBadge :visibility="document.visibility" />
      </div>
      <h3 class="font-headline text-lg leading-snug font-bold tracking-tight uppercase transition-colors group-hover:text-highlight">{{ document.title }}</h3>
      <p v-if="document.summary" class="line-clamp-3 text-sm text-muted-foreground">{{ document.summary }}</p>
      <p class="hud-readout mt-auto pt-1 text-xs text-muted-foreground">{{ $t("information.updated", { date: $td(document.updatedAt, { dateStyle: "medium" }) }) }}</p>
    </article>
  </i18n-link>
</template>

<script lang="ts" setup>
defineProps<{ document: InfoDocumentSummary }>();
</script>
