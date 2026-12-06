<template>
  <div class="relative flex min-h-dvh flex-col">
    <header class="flex items-center justify-between gap-4 p-4">
      <i18n-link :to="{ name: 'index' }" :class="buttonVariants({ variant: 'tertiary', size: 'sm' })">
        <LucideArrowLeft aria-hidden="true" />
        {{ $t("layout-centered.menu.home") }}
      </i18n-link>
      <div class="flex items-center gap-1">
        <ThemeModeSelector :show-label="false" side="bottom" />
        <ThemeLanguageSelector :show-label="false" side="bottom" />
      </div>
    </header>
    <main class="flex flex-1 items-center justify-center px-4 pb-16">
      <div class="w-full max-w-[30rem]">
        <div class="mb-6 flex items-center gap-4">
          <span class="logo-plate size-11 shrink-0">
            <ThemeTintedImage src="/LogoMark.webp" class="size-full text-(--logo-mark)" />
          </span>
          <div class="min-w-0">
            <ThemeTintedImage src="/LogoTextSmall.webp" label="Ruehrstaat Squadron" align="start" class="h-6 w-44 text-(--wordmark)" />
            <p class="mt-1 text-xs font-medium text-muted-foreground">{{ $t("layout-centered.terminal") }}</p>
          </div>
        </div>
        <section class="relative border-t-2 border-t-primary bg-card shadow-sm dark:shadow-none hud-chamfer">
          <div class="p-6 sm:p-8">
            <slot />
          </div>
        </section>
      </div>
    </main>
  </div>
</template>

<script lang="ts" setup>
import { buttonVariants } from "@/components/ui/button";
</script>
