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
          <img src="/LogoMark.webp" alt="" width="48" height="48" class="size-12 shrink-0 object-contain" />
          <div class="min-w-0">
            <HudSectionLabel code="AUTH">{{ $t("layout-centered.terminal") }}</HudSectionLabel>
            <img
              src="/LogoTextSmall.webp"
              alt="Ruehrstaat Squadron"
              width="192"
              height="28"
              class="mt-2 h-7 w-48 object-contain object-left brightness-0 opacity-80 dark:opacity-100 dark:brightness-100"
            />
          </div>
        </div>
        <section class="relative bg-card hud-chamfer">
          <div class="hud-powerbar absolute inset-x-0 top-0" aria-hidden="true" />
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
