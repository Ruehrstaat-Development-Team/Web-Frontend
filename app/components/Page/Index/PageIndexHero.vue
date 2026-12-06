<template>
  <section class="relative isolate overflow-hidden">
    <!-- Masked instead of painted out, so the page grid shows through below the hero. -->
    <div class="absolute inset-0 -z-10 mask-b-from-60% mask-b-to-100%" aria-hidden="true">
      <ThemeImage dark_src="/BackgroundDark.webp" light_src="/BackgroundLight.webp" class="size-full opacity-60 dark:opacity-55 dark:saturate-50" />
      <div class="absolute inset-0 bg-linear-to-r from-background via-background/75 to-background/10" />
    </div>

    <div class="hero-width mx-auto flex min-h-[min(44rem,80vh)] flex-col justify-center gap-12 py-20 @6xl/main:flex-row @6xl/main:items-end @6xl/main:justify-between">
      <div class="min-w-0 max-w-4xl">
        <HudSectionLabel code="ED" class="mb-6">{{ $t("hero.label") }}</HudSectionLabel>
        <h1 class="font-headline text-4xl font-bold uppercase leading-[0.9] tracking-tight @md/main:text-5xl @2xl/main:text-7xl @7xl/main:text-8xl">
          <span class="block text-foreground">{{ $t("hero.title") }}</span>
          <span class="block text-highlight">{{ $t("hero.title-highlight") }}</span>
        </h1>
        <p class="mt-8 max-w-2xl text-lg leading-relaxed text-muted-foreground">{{ $t("hero.description") }}</p>
        <div class="mt-10 flex flex-wrap gap-3">
          <i18n-link :to="{ name: 'carrier' }" :class="buttonVariants({ variant: 'primary', size: 'lg' })">
            {{ $t("hero.cta-fleet") }}
            <LucideArrowRight aria-hidden="true" />
          </i18n-link>
          <i18n-link :to="{ name: 'commanders' }" :class="buttonVariants({ variant: 'secondary', size: 'lg' })">
            {{ $t("hero.cta-commanders") }}
          </i18n-link>
        </div>
      </div>

      <div class="w-full max-w-sm shrink-0 border border-border/60 p-6 hud-glass hud-chamfer">
        <HudSectionLabel code="LIVE">{{ $t("hero.status") }}</HudSectionLabel>
        <div class="mt-5 grid grid-cols-2 gap-6">
          <HudStat :label="$ts('hero.carriers')" :value="carriers === null ? null : $tn(carriers)" size="lg" tone="highlight" />
          <HudStat :label="$ts('hero.commanders')" :value="commanders === null ? null : $tn(commanders)" size="lg" tone="highlight" />
        </div>
      </div>
    </div>
  </section>
</template>

<script lang="ts" setup>
import { buttonVariants } from "@/components/ui/button";

// Home hero. The counts come from the public endpoints; null shows "—" while loading or on errors.
defineProps<{ carriers: number | null; commanders: number | null }>();
</script>

<style scoped>
.hero-width {
  width: 100em;
  max-width: calc(90% - calc(var(--spacing) * 7));
}
</style>
