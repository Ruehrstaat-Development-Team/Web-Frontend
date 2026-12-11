<template>
  <li class="grid gap-3 border border-border p-3">
    <!-- Which carrier, and what its owner can do with it -->
    <div class="flex items-start justify-between gap-3">
      <div class="min-w-0">
        <i18n-link :to="{ name: 'carrier-id', params: { id: carrier.id } }" class="block truncate font-medium hover:text-highlight">{{ carrier.name }}</i18n-link>
        <p class="hud-readout truncate text-xs text-muted-foreground">
          {{ carrier.callsign }}<template v-if="carrier.owner"> · CMDR {{ carrier.owner.cmdrName }}</template>
        </p>
      </div>
      <DropdownMenu v-if="canManage || canLinkRoute || canRemove">
        <DropdownMenuTrigger as-child>
          <Button variant="ghost" size="icon" class="-mt-1.5 -mr-1.5 shrink-0" :aria-label="$ts('logistics-carrier.manage', { name: carrier.name })">
            <LucideEllipsisVertical />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <template v-if="canManage">
            <DropdownMenuItem @select="emit('count')"><LucideClipboardList />{{ $t("logistics-carrier.count-hold") }}</DropdownMenuItem>
            <DropdownMenuItem @select="emit('space')"><LucideRuler />{{ $t("logistics-carrier.set-space") }}</DropdownMenuItem>
          </template>
          <DropdownMenuItem v-if="canLinkRoute" @select="emit('route')"
            ><LucideTrainTrack />{{ $t(carrier.route ? "logistics-carrier.change-route" : "logistics-carrier.link-route") }}</DropdownMenuItem
          >
          <template v-if="canRemove">
            <DropdownMenuSeparator v-if="canManage || canLinkRoute" />
            <DropdownMenuItem class="text-destructive focus:text-destructive" @select="emit('remove')"><LucideX />{{ $t("logistics-carrier.remove-from-operation") }}</DropdownMenuItem>
          </template>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>

    <!-- Where it is, or where it is jumping; the jump names where it still is. -->
    <div class="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5 text-sm">
      <p v-if="carrier.jump" class="flex min-w-0 items-start gap-2 text-highlight">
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
      <p v-else class="flex min-w-0 items-start gap-2">
        <LucideMapPin class="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span class="grid min-w-0">
          <span class="font-medium">{{ carrier.location || $t("logistics-carrier.location-unknown") }}</span>
          <span v-if="carrier.locationSince" class="text-xs text-muted-foreground" :title="fullTime(carrier.locationSince)">
            {{ $t("logistics-carrier.since", { time: relativeTime(carrier.locationSince) }) }}
          </span>
        </span>
      </p>
      <span v-if="carrier.atDestination || carrier.atSource" class="flex flex-wrap gap-1.5">
        <Badge v-if="carrier.atDestination" variant="success">{{ $t(type === "colonisation" ? "logistics-carrier.at-site" : "logistics-carrier.at-destination") }}</Badge>
        <Badge v-if="carrier.atSource" variant="secondary">{{ $t(type === "mining" ? "logistics-carrier.at-mining-spot" : "logistics-carrier.at-source") }}</Badge>
      </span>
    </div>

    <!-- What its market does with the operation's commodities -->
    <div v-if="carrier.orders.length" class="grid gap-1">
      <p v-for="order in carrier.orders" :key="order.commodity" class="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
        <span class="min-w-0">
          <span class="mr-1.5 font-headline text-xs font-semibold" :class="order.demand > 0 ? 'text-success' : 'text-highlight'">{{
            $t(order.demand > 0 ? "logistics-carrier.buys" : "logistics-carrier.sells")
          }}</span>
          {{ order.name }}
        </span>
        <span class="hud-readout text-xs text-muted-foreground">
          {{ $tn(order.demand > 0 ? order.demand : order.stock) }} t · {{ $tn(order.demand > 0 ? order.sellPrice : order.buyPrice) }} cr/t
        </span>
      </p>
    </div>
    <p v-else class="text-xs text-muted-foreground">{{ $t(carrier.marketSeenAt ? "logistics-carrier.no-orders" : "logistics-carrier.market-unknown") }}</p>

    <!-- The hold it gives the operation; what still needs the owner stays in sight -->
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
      <p v-if="carrier.space === null" class="text-xs text-amber">{{ $t(canManage ? "logistics-carrier.space-unknown-owner" : "logistics-carrier.space-unknown") }}</p>
      <p v-else class="text-xs text-muted-foreground">
        <span class="text-foreground">{{ carrier.room ? $t("logistics-carrier.room", { room: $tn(carrier.room) }) : $t("logistics-carrier.full") }}</span>
        <template v-if="carrier.spaceCap !== null"> · {{ $t("logistics-carrier.space-capped", { cap: $tn(carrier.spaceCap) }) }}</template>
      </p>
      <p v-if="!carrier.countedAt" class="text-xs text-amber">{{ $t(carrier.tracked ? "logistics-carrier.partly-counted" : "logistics-carrier.not-counted") }}</p>
    </div>

    <!-- How fresh all that is, and the rest worth knowing: quiet, like the meta row of the list's cards -->
    <ul class="flex flex-wrap gap-x-4 gap-y-1 border-t border-border pt-2.5 text-xs text-muted-foreground">
      <li v-if="carrier.dockingAccess" class="flex items-center gap-1.5" :title="$ts('carrier.fields.docking')">
        <LucideShieldCheck class="size-3.5 shrink-0" aria-hidden="true" />
        <span
          ><span class="sr-only">{{ $t("carrier.fields.docking") }}: </span>{{ $t(`carrier.dockingaccess.${carrier.dockingAccess}`) }}</span
        >
      </li>
      <li v-if="carrier.marketSeenAt" class="flex items-center gap-1.5" :title="fullTime(carrier.marketSeenAt)">
        <LucideStore class="size-3.5 shrink-0" aria-hidden="true" />
        {{ $t("logistics-carrier.market-seen", { time: relativeTime(carrier.marketSeenAt) }) }}
      </li>
      <li v-if="carrier.space !== null && carrier.spaceSeenAt" class="flex items-center gap-1.5" :title="$ts('logistics-carrier.space-follows', { time: fullTime(carrier.spaceSeenAt) })">
        <LucideRuler class="size-3.5 shrink-0" aria-hidden="true" />
        {{ $t("logistics-carrier.space-seen", { time: relativeTime(carrier.spaceSeenAt) }) }}
      </li>
      <li v-if="carrier.countedAt" class="flex items-center gap-1.5" :title="$ts('logistics-carrier.counted', { time: fullTime(carrier.countedAt) })">
        <LucideClipboardCheck class="size-3.5 shrink-0" aria-hidden="true" />
        {{ $t("logistics-carrier.counted-short", { time: relativeTime(carrier.countedAt) }) }}
      </li>
      <li v-if="carrier.route && !hideRoute" class="flex min-w-0 items-center gap-1.5">
        <LucideTrainTrack class="size-3.5 shrink-0" aria-hidden="true" />
        <i18n-link :to="{ name: 'timetable-id', params: { id: carrier.route.id } }" class="truncate hover:text-highlight">
          <span class="sr-only">{{ $t("timetable.card.title") }}: </span>{{ carrier.route.from }} → {{ carrier.route.to }}
        </i18n-link>
      </li>
      <li v-if="carrier.otherOperations.length" class="flex items-center gap-1.5">
        <LucideLayers class="size-3.5 shrink-0" aria-hidden="true" />
        {{ $t("logistics.also-in", { operations: carrier.otherOperations.map((op) => op.name).join(", ") }) }}
      </li>
    </ul>
  </li>
</template>

<script lang="ts" setup>
// One carrier of an operation: where it is or is jumping to, what it buys or sells of the
// operation's commodities, and how much of its hold the operation fills. Where the numbers come
// from sits in a quiet footer; only what needs the owner's hand is called out in the body.
const props = defineProps<{
  carrier: OperationCarrier;
  type: OperationType;
  /** Owner or admin: counts the hold and sets the space. */
  canManage: boolean;
  /** Owner, admin or the operation's creator. */
  canLinkRoute: boolean;
  canRemove: boolean;
  /** The page shows the linked route in full already (while the operation is underway). */
  hideRoute?: boolean;
}>();
const emit = defineEmits<{ count: []; space: []; route: []; remove: [] }>();

const { $ts } = useI18n();
const { fullTime, shortTime, relativeTime, isPast } = useTimeFormat();

const holdPercent = computed(() => {
  const space = props.carrier.space;
  if (!space) return props.carrier.cargo > 0 ? 100 : 0;
  return Math.min(100, (props.carrier.cargo / space) * 100);
});
</script>
