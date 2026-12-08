<template>
  <li class="grid gap-3 border border-border p-3">
    <div class="flex items-start justify-between gap-3">
      <div class="min-w-0">
        <i18n-link :to="{ name: 'carrier-id', params: { id: carrier.id } }" class="block truncate font-medium hover:text-highlight">{{ carrier.name }}</i18n-link>
        <p class="hud-readout truncate text-xs text-muted-foreground">
          {{ carrier.callsign }}<template v-if="carrier.owner"> · CMDR {{ carrier.owner.cmdrName }}</template>
        </p>
      </div>
      <div class="flex shrink-0 gap-1">
        <Button
          v-if="canManage"
          variant="ghost"
          size="icon"
          :aria-label="$ts('logistics-carrier.set-space', { name: carrier.name })"
          :title="$ts('logistics-carrier.set-space', { name: carrier.name })"
          @click="emit('space')"
        >
          <LucideRuler />
        </Button>
        <Button
          v-if="canManage"
          variant="ghost"
          size="icon"
          :aria-label="$ts('logistics-carrier.count-hold', { name: carrier.name })"
          :title="$ts('logistics-carrier.count-hold', { name: carrier.name })"
          @click="emit('count')"
        >
          <LucideClipboardList />
        </Button>
        <Button
          v-if="canRemove"
          variant="ghost"
          size="icon"
          :aria-label="$ts('logistics-carrier.remove', { name: carrier.name })"
          :title="$ts('logistics-carrier.remove', { name: carrier.name })"
          @click="emit('remove')"
        >
          <LucideX />
        </Button>
      </div>
    </div>

    <!-- Where it is, and where it is going -->
    <div class="grid gap-1.5 text-sm">
      <p class="flex items-start gap-2">
        <LucideMapPin class="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span class="min-w-0">
          <span class="font-medium">{{ carrier.location || $t("logistics-carrier.location-unknown") }}</span>
          <span v-if="carrier.locationSince && !carrier.jump" class="text-xs text-muted-foreground" :title="fullTime(carrier.locationSince)">
            · {{ $t("logistics-carrier.since", { time: relativeTime(carrier.locationSince) }) }}</span
          >
        </span>
      </p>
      <p v-if="carrier.jump" class="flex items-start gap-2 text-highlight">
        <LucideNavigation class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <span>
          {{
            $t(isPast(carrier.jump.departs) ? "logistics-carrier.jumped" : "logistics-carrier.jumping", {
              from: carrier.jump.from,
              to: carrier.jump.to,
              at: shortTime(carrier.jump.departs),
              time: relativeTime(carrier.jump.departs),
            })
          }}
        </span>
      </p>
      <div v-if="carrier.atDestination || carrier.atSource || carrier.dockingAccess" class="flex flex-wrap gap-1.5">
        <Badge v-if="carrier.atDestination" variant="success">{{ $t(type === "colonisation" ? "logistics-carrier.at-site" : "logistics-carrier.at-destination") }}</Badge>
        <Badge v-if="carrier.atSource" variant="secondary">{{ $t(type === "mining" ? "logistics-carrier.at-mining-spot" : "logistics-carrier.at-source") }}</Badge>
        <Badge v-if="carrier.dockingAccess" variant="outline" :title="$ts('carrier.fields.docking')">
          <LucideShieldCheck aria-hidden="true" />
          {{ $t(`carrier.dockingaccess.${carrier.dockingAccess}`) }}
        </Badge>
      </div>
    </div>

    <!-- What its market does with the operation's commodities -->
    <div v-if="carrier.orders.length" class="grid gap-1">
      <p v-for="order in carrier.orders" :key="order.commodity" class="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
        <span>
          <span class="text-xs font-medium tracking-wide uppercase" :class="order.demand > 0 ? 'text-success' : 'text-highlight'">{{
            $t(order.demand > 0 ? "logistics-carrier.buys" : "logistics-carrier.sells")
          }}</span>
          {{ order.name }}
        </span>
        <span class="hud-readout text-xs text-muted-foreground">
          {{ $tn(order.demand > 0 ? order.demand : order.stock) }} t · {{ $tn(order.demand > 0 ? order.sellPrice : order.buyPrice) }} cr/t
        </span>
      </p>
      <p v-if="carrier.marketSeenAt" class="text-xs text-muted-foreground" :title="fullTime(carrier.marketSeenAt)">
        {{ $t("logistics-carrier.market-seen", { time: relativeTime(carrier.marketSeenAt) }) }}
      </p>
    </div>
    <p v-else class="text-xs text-muted-foreground">
      {{ carrier.marketSeenAt ? $t("logistics-carrier.no-orders", { time: relativeTime(carrier.marketSeenAt) }) : $t("logistics-carrier.market-unknown") }}
    </p>

    <!-- The hold it gives the operation -->
    <div class="grid gap-1.5">
      <div class="flex items-baseline justify-between gap-3 text-xs">
        <span class="hud-label text-muted-foreground">{{ $t("logistics-carrier.hold") }}</span>
        <span class="hud-readout">
          <span class="text-foreground">{{ $tn(carrier.cargo) }}</span>
          <template v-if="carrier.space !== null"> / {{ $tn(carrier.space) }}</template> t
        </span>
      </div>
      <div
        v-if="carrier.space !== null"
        class="hud-bar"
        role="progressbar"
        :aria-valuenow="carrier.cargo"
        aria-valuemin="0"
        :aria-valuemax="carrier.space"
        :aria-valuetext="$ts('logistics-carrier.hold-label', { cargo: $tn(carrier.cargo), space: $tn(carrier.space) })"
      >
        <div class="h-full bg-chart-2 transition-[width] duration-500 ease-out motion-reduce:transition-none" :style="{ width: `${holdPercent}%` }" />
      </div>
      <p class="text-xs" :class="carrier.space === null ? 'text-amber' : 'text-muted-foreground'">
        <template v-if="carrier.space === null">{{ $t(canManage ? "logistics-carrier.space-unknown-owner" : "logistics-carrier.space-unknown") }}</template>
        <template v-else>
          <span class="text-foreground">{{ carrier.room ? $t("logistics-carrier.room", { room: $tn(carrier.room) }) : $t("logistics-carrier.full") }}</span>
          <template v-if="carrier.spaceSeenAt">
            · <span :title="fullTime(carrier.spaceSeenAt)">{{ $t("logistics-carrier.space-follows", { time: relativeTime(carrier.spaceSeenAt) }) }}</span></template
          >
          <template v-if="carrier.spaceCap !== null"> · {{ $t("logistics-carrier.space-capped", { cap: $tn(carrier.spaceCap) }) }}</template>
        </template>
      </p>
      <p class="text-xs" :class="carrier.countedAt ? 'text-muted-foreground' : 'text-amber'">
        {{
          carrier.countedAt ? $t("logistics-carrier.counted", { time: fullTime(carrier.countedAt) }) : carrier.tracked ? $t("logistics-carrier.partly-counted") : $t("logistics-carrier.not-counted")
        }}
      </p>
    </div>

    <p v-if="carrier.otherOperations.length" class="text-xs text-muted-foreground">{{ $t("logistics.also-in", { operations: carrier.otherOperations.map((op) => op.name).join(", ") }) }}</p>
  </li>
</template>

<script lang="ts" setup>
// One carrier of an operation: where it is or is jumping to, what it buys or sells of the
// operation's commodities, and how much of its hold the operation fills.
const props = defineProps<{
  carrier: OperationCarrier;
  type: OperationType;
  /** Owner or admin: counts the hold and sets the space. */
  canManage: boolean;
  canRemove: boolean;
}>();
const emit = defineEmits<{ count: []; space: []; remove: [] }>();

const { $ts } = useI18n();
const { fullTime, shortTime, relativeTime, isPast } = useTimeFormat();

const holdPercent = computed(() => {
  const space = props.carrier.space;
  if (!space) return props.carrier.cargo > 0 ? 100 : 0;
  return Math.min(100, (props.carrier.cargo / space) * 100);
});
</script>
