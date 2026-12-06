<template>
  <i18n-link
    :to="{ name: 'carrier-id', params: { id: carrier.id } }"
    class="group block h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
  >
    <article class="relative flex h-full flex-col bg-card transition-colors duration-200 hud-chamfer group-hover:bg-surface-bright">
      <CarrierImage :carrier="carrier" class="h-28 shrink-0">
        <Badge variant="solid" class="absolute top-3 left-3">{{ $t(`carrier.category.${carrier.category}`) }}</Badge>
      </CarrierImage>
      <div class="flex flex-1 flex-col gap-4 p-5">
        <div class="min-w-0">
          <h3 class="truncate font-headline text-lg font-bold tracking-[-0.015em] transition-colors group-hover:text-highlight">{{ carrier.name }}</h3>
          <p class="hud-readout mt-0.5 text-xs tracking-[0.14em] text-highlight">{{ carrier.callsign }}</p>
        </div>
        <dl class="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
          <div class="min-w-0">
            <dt class="hud-label text-muted-foreground">{{ $t("carrier.fields.location") }}</dt>
            <dd class="mt-0.5 flex items-center gap-1.5 truncate"><LucideMapPin class="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />{{ carrier.currentLocation || $t("carrier.fields.location-unknown") }}</dd>
          </div>
          <div class="min-w-0">
            <dt class="hud-label text-muted-foreground">{{ $t("carrier.fields.docking") }}</dt>
            <dd class="mt-0.5 truncate">{{ $t(`carrier.dockingaccess.${carrier.dockingAccess}`) }}</dd>
          </div>
          <div class="min-w-0">
            <dt class="hud-label text-muted-foreground">{{ $t("carrier.fields.owner") }}</dt>
            <dd class="mt-0.5 truncate">{{ carrier.owner || $t("carrier.form.no-owner") }}</dd>
          </div>
          <div class="min-w-0">
            <dt class="hud-label text-muted-foreground">{{ $t("carrier.fields.services") }}</dt>
            <dd class="hud-readout mt-0.5">{{ carrier.services.length }}</dd>
          </div>
        </dl>
        <div v-if="telemetry && hasTelemetry(carrier)" class="mt-auto grid gap-3 border-t border-border pt-4">
          <DefaultProgressData :progress="percentOf(carrier.fuelLevel, CARRIER_FUEL_CAPACITY)" :data-string="`${$t('carrier.fields.fuel')} ${$tn(carrier.fuelLevel)} t`" color="var(--amber)" />
          <DefaultProgressData :progress="percentOf(carrier.cargoUsed, carrier.cargoSpace)" :data-string="`${$t('carrier.fields.cargo')} ${$tn(carrier.cargoUsed)} / ${$tn(carrier.cargoSpace)} t`" />
        </div>
      </div>
    </article>
  </i18n-link>
</template>

<script lang="ts" setup>
// Fleet registry card. `telemetry` adds fuel/cargo bars for full (owner/admin) carriers.
withDefaults(defineProps<{ carrier: Carrier; telemetry?: boolean }>(), { telemetry: false });
</script>
