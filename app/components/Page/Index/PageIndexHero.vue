<template>
  <section class="relative isolate overflow-hidden border-b border-border/70">
    <!-- Ambient glow and the large squadron mark; both come from the theme (--hero-glow, --hero-mark). -->
    <div class="pointer-events-none absolute inset-0 -z-10 select-none overflow-hidden" aria-hidden="true">
      <!-- Opaque cut-out of the mark under the glow, so the page grid doesn't show through the faint logo. -->
      <ThemeTintedImage src="/LogoMark.svg" :class="[markPosition, 'text-background']" />
      <div class="absolute inset-0 bg-[radial-gradient(ellipse_60%_55%_at_82%_18%,var(--hero-glow),transparent_72%)]" />
      <ThemeTintedImage src="/LogoMark.svg" :class="[markPosition, 'text-(--hero-mark) opacity-(--hero-mark-opacity)']" />
    </div>

    <div class="hero-width mx-auto flex min-h-[min(34rem,68vh)] flex-col justify-center gap-10 py-16 @5xl/main:flex-row @5xl/main:items-end @5xl/main:justify-between lg:py-20">
      <div class="min-w-0 max-w-3xl">
        <HudSectionLabel class="mb-5">{{ $t("hero.label") }}</HudSectionLabel>
        <h1 class="font-headline text-4xl font-bold leading-[0.98] tracking-[-0.035em] @md/main:text-5xl @2xl/main:text-6xl @7xl/main:text-7xl">
          <span class="block text-foreground">{{ $t("hero.title") }}</span>
          <span class="block text-highlight">{{ $t("hero.title-highlight") }}</span>
        </h1>
        <p class="mt-6 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">{{ $t("hero.description") }}</p>
        <div class="mt-8 flex flex-wrap gap-3">
          <i18n-link :to="{ name: 'carrier' }" :class="buttonVariants({ variant: 'primary', size: 'lg' })">
            {{ $t("hero.cta-fleet") }}
            <LucideArrowRight aria-hidden="true" />
          </i18n-link>
          <i18n-link :to="{ name: 'commanders' }" :class="buttonVariants({ variant: 'secondary', size: 'lg' })">
            {{ $t("hero.cta-commanders") }}
          </i18n-link>
        </div>
      </div>

      <div class="w-full max-w-xs shrink-0 border-t-2 border-t-primary bg-card/90 p-5 shadow-sm backdrop-blur-md hud-chamfer dark:bg-card/85 dark:shadow-none sm:p-6">
        <p class="text-xs font-medium text-muted-foreground">{{ $t("hero.status") }}</p>
        <div class="mt-4 grid grid-cols-2 divide-x divide-border">
          <HudStat :label="$ts('hero.carriers')" :value="carriers === null ? null : $tn(carriers)" size="lg" tone="highlight" class="pr-4" />
          <HudStat :label="$ts('hero.commanders')" :value="commanders === null ? null : $tn(commanders)" size="lg" tone="highlight" class="pl-5" />
        </div>
      </div>
    </div>
  </section>
</template>

<script lang="ts" setup>
import { buttonVariants } from "@/components/ui/button";

// Home hero. The counts come from the public endpoints; null shows "—" while loading or on errors.
defineProps<{ carriers: number | null; commanders: number | null }>();

// Shared by the logo and its backdrop, which must line up exactly.
const markPosition = "absolute -top-12 -right-20 size-[26rem] sm:-top-24 sm:size-[34rem] lg:right-[4%]";
</script>

<style scoped>
.hero-width {
  width: 100em;
  max-width: calc(90% - calc(var(--spacing) * 7));
}
</style>
