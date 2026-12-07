<template>
  <form class="grid gap-6" novalidate @submit="onSubmit">
    <div class="grid items-start gap-6 @4xl/main:grid-cols-2">
      <!-- Identity -->
      <HudPanel :title="$ts('carrier.form.identity')" :icon="LucideIdCard" rail>
        <div class="grid gap-4 sm:grid-cols-2">
          <DefaultLabeledInput :label="$ts('carrier.fields.name')" name="name" v-slot="field" class="sm:col-span-2">
            <Input autocomplete="off" v-bind="field" />
          </DefaultLabeledInput>
          <DefaultLabeledInput :label="$ts('carrier.fields.callsign')" name="callsign" v-slot="field">
            <CarrierCallsignInput v-bind="field" />
          </DefaultLabeledInput>
          <DefaultLabeledInput :label="$ts('carrier.fields.market-id')" name="marketId" v-slot="field">
            <Input inputmode="numeric" autocomplete="off" class="hud-readout" v-bind="field" />
          </DefaultLabeledInput>
          <FormField v-slot="{ componentField }" name="category">
            <FormItem>
              <FormLabel>{{ $t("carrier.fields.category") }}</FormLabel>
              <Select v-bind="componentField">
                <FormControl>
                  <SelectTrigger class="w-full"><SelectValue :placeholder="$ts('carrier.form.choose')" /></SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem v-for="category in categories" :key="category" :value="category">{{ $t(`carrier.category.${category}`) }}</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          </FormField>
          <FormField v-if="canAssignOwner" v-slot="{ componentField }" name="ownerId">
            <FormItem>
              <FormLabel>{{ $t("carrier.fields.owner") }}</FormLabel>
              <Select v-bind="componentField">
                <FormControl>
                  <SelectTrigger class="w-full"><SelectValue :placeholder="$ts('carrier.form.no-owner')" /></SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem v-for="option in owners" :key="option.id" :value="option.id">
                    {{ option.cmdrName }} <span class="text-muted-foreground">({{ option.nickname }})</span>
                  </SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          </FormField>
        </div>
      </HudPanel>

      <!-- Operations -->
      <HudPanel :title="$ts('carrier.form.operations')" :icon="LucideRadioTower">
        <div class="grid gap-4">
          <DefaultLabeledInput :label="$ts('carrier.fields.location')" name="currentLocation" v-slot="field">
            <Input autocomplete="off" v-bind="field" />
          </DefaultLabeledInput>
          <FormField v-slot="{ componentField }" name="dockingAccess">
            <FormItem>
              <FormLabel>{{ $t("carrier.fields.docking") }}</FormLabel>
              <Select v-bind="componentField">
                <FormControl>
                  <SelectTrigger class="w-full"><SelectValue :placeholder="$ts('carrier.form.choose')" /></SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem v-for="access in dockingOptions" :key="access" :value="access">{{ $t(`carrier.dockingaccess.${access}`) }}</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          </FormField>
          <!-- Not returned by the API, so it can only be set when creating. -->
          <button
            v-if="mode === 'create'"
            type="button"
            role="switch"
            :aria-checked="!!form.values.allowNotorious"
            class="flex cursor-pointer items-center justify-between gap-4 border border-border px-4 py-3 text-left transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            @click="form.setFieldValue('allowNotorious', !form.values.allowNotorious)"
          >
            <span>
              <span class="block text-sm font-medium">{{ $t("carrier.fields.allow-notorious") }}</span>
              <span class="block text-xs text-muted-foreground">{{ $t("carrier.form.allow-notorious-hint") }}</span>
            </span>
            <span :class="['relative h-5 w-9 shrink-0 border transition-colors', form.values.allowNotorious ? 'border-primary bg-primary/30' : 'border-border bg-muted']" aria-hidden="true">
              <span :class="['absolute top-0.5 size-3.5 transition-all', form.values.allowNotorious ? 'left-[1.1rem] bg-highlight' : 'left-0.5 bg-muted-foreground']" />
            </span>
          </button>
        </div>
      </HudPanel>

      <!-- Services -->
      <HudPanel :title="$ts('carrier.fields.services')" :icon="LucideBlocks" class="@4xl/main:col-span-2">
        <template #actions>
          <Badge variant="secondary">{{ selectedServices.length }} / {{ services.length }}</Badge>
        </template>
        <div class="grid gap-5">
          <fieldset v-for="group in serviceGroups" :key="group.key" class="grid gap-2">
            <legend class="hud-label mb-2 text-muted-foreground">{{ $t(group.label) }}</legend>
            <div class="flex flex-wrap gap-2">
              <button
                v-for="service in group.services"
                :key="service.name"
                type="button"
                :aria-pressed="selectedServices.includes(service.name)"
                :class="[
                  'flex h-9 cursor-pointer items-center gap-2 border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  selectedServices.includes(service.name) ? 'border-primary bg-primary/15 text-highlight' : 'border-border text-muted-foreground hover:border-primary/50 hover:text-foreground',
                ]"
                @click="toggleService(service.name)"
              >
                <LucideCheck v-if="selectedServices.includes(service.name)" class="size-3.5" aria-hidden="true" />
                {{ service.label }}
              </button>
            </div>
          </fieldset>
          <p v-if="!services.length" class="text-sm text-muted-foreground">{{ $t("carrier.form.services-loading") }}</p>
        </div>
      </HudPanel>

      <!-- Telemetry -->
      <HudPanel :title="$ts('carrier.form.telemetry')" :icon="LucideGauge" class="@4xl/main:col-span-2">
        <p class="mb-4 text-sm text-muted-foreground">{{ $t("carrier.form.telemetry-hint") }}</p>
        <div class="grid gap-4 sm:grid-cols-2 @4xl/main:grid-cols-5">
          <DefaultLabeledInput v-for="field in telemetryFields" :key="field.name" :label="$ts(field.label)" :name="field.name" v-slot="binding">
            <Input type="number" :inputmode="field.min === 0 ? 'numeric' : 'text'" :min="field.min" :max="field.max" step="1" class="hud-readout" v-bind="binding" />
          </DefaultLabeledInput>
        </div>
      </HudPanel>
    </div>

    <HudAlert v-if="formError" variant="error">{{ formError }}</HudAlert>
    <div class="flex flex-wrap justify-end gap-2">
      <Button type="button" variant="ghost" :disabled="busy" @click="$emit('cancel')">{{ $t("common.cancel") }}</Button>
      <Button type="submit" variant="primary" :disabled="busy">
        <LucideLoaderCircle v-if="busy" class="animate-spin" />
        {{ mode === "create" ? $t("carrier.form.create") : $t("common.save") }}
      </Button>
    </div>
  </form>
</template>

<script lang="ts" setup>
import { LucideBlocks, LucideGauge, LucideIdCard, LucideRadioTower } from "@lucide/vue";
import { z } from "zod";
import type { CarrierFormValues } from "~/utils/carrier";

const props = defineProps<{
  mode: "create" | "edit";
  carrier?: Carrier;
  /** Admins may set the owner. */
  canAssignOwner?: boolean;
  /** Persists the values; rejects with the API error to show it in the form. */
  save: (values: CarrierFormValues) => Promise<void>;
}>();
defineEmits<{ cancel: [] }>();

const { $api } = useNuxtApp();
const { $ts } = useI18n();
const carrierApi = carrierRepository($api);
const userApi = userRepository($api);
const { message } = useApiError();
const validators = useValidators();

const { data: serviceData } = useAsyncData("carrier-services", () => carrierApi.getServices(), { default: () => [] as CarrierService[] });
const { data: categoryData } = useAsyncData("carrier-categories", () => carrierApi.getCategories(), { default: () => CARRIER_CATEGORY_ORDER });
const { data: dockingData } = useAsyncData("carrier-docking", () => carrierApi.getDockingAccessOptions(), { default: () => [] as DockingAccess[] });
const { data: ownerData } = useAsyncData("carrier-owners", () => (props.canAssignOwner ? userApi.getAllUsers() : Promise.resolve([] as User[])), { default: () => [] as User[] });

const services = computed(() => sortServices(serviceData.value ?? []));
const categories = computed(() => categoryData.value ?? CARRIER_CATEGORY_ORDER);
const dockingOptions = computed(() => dockingData.value ?? []);
const owners = computed(() => [...(ownerData.value ?? [])].sort((a, b) => a.cmdrName.localeCompare(b.cmdrName)));
const serviceGroups = computed(() =>
  [
    { key: "standard", label: "carrier.form.services-standard", services: services.value.filter((service) => !service.odyssey) },
    { key: "odyssey", label: "carrier.form.services-odyssey", services: services.value.filter((service) => service.odyssey) },
  ].filter((group) => group.services.length)
);

const telemetryFields = [
  { name: "fuelLevel", label: "carrier.fields.fuel-t", min: 0, max: CARRIER_FUEL_CAPACITY },
  { name: "cargoSpace", label: "carrier.fields.cargo-space", min: 0, max: CARRIER_CARGO_CAPACITY },
  { name: "cargoUsed", label: "carrier.fields.cargo-used", min: 0, max: CARRIER_CARGO_CAPACITY },
  // Upkeep the bank can't cover puts a carrier into debt.
  { name: "balance", label: "carrier.fields.balance", min: undefined, max: undefined },
  { name: "reserveBalance", label: "carrier.fields.reserve", min: 0, max: undefined },
] as const;

const busy = ref(false);
const formError = ref<string | null>(null);

const count = (max?: number, min: number | null = 0) =>
  z.preprocess(
    (value) => (value === "" || value === null || value === undefined ? undefined : Number(value)),
    z
      .number({ invalid_type_error: $ts("validation.number") })
      .int($ts("validation.number"))
      .min(min ?? Number.MIN_SAFE_INTEGER, $ts("validation.min", { min: min ?? Number.MIN_SAFE_INTEGER }))
      .max(max ?? Number.MAX_SAFE_INTEGER, $ts("validation.max", { max: max ?? Number.MAX_SAFE_INTEGER }))
      .optional()
  );

const form = useForm({
  validationSchema: computed(() =>
    toTypedSchema(
      z
        .object({
          name: validators.required(),
          callsign: validators.required().regex(CARRIER_CALLSIGN_PATTERN, $ts("validation.callsign")),
          marketId: validators.required().regex(/^\d+$/, $ts("validation.digits")),
          category: z.string({ required_error: $ts("validation.required") }).min(1, $ts("validation.required")),
          dockingAccess: z.string({ required_error: $ts("validation.required") }).min(1, $ts("validation.required")),
          currentLocation: validators.required(),
          ownerId: z.string().optional(),
          allowNotorious: z.boolean().optional(),
          services: z.array(z.string()).default([]),
          fuelLevel: count(CARRIER_FUEL_CAPACITY),
          cargoSpace: count(CARRIER_CARGO_CAPACITY),
          cargoUsed: count(CARRIER_CARGO_CAPACITY),
          balance: count(undefined, null),
          reserveBalance: count(),
        })
        .refine((values) => values.cargoUsed === undefined || values.cargoSpace === undefined || values.cargoUsed <= values.cargoSpace, {
          message: $ts("carrier.form.cargo-exceeds"),
          path: ["cargoUsed"],
        })
    )
  ),
  initialValues: props.carrier ? carrierFormValues(props.carrier) : { services: [], allowNotorious: false },
});

const selectedServices = computed<string[]>(() => form.values.services ?? []);

function toggleService(name: string) {
  const current = selectedServices.value;
  form.setFieldValue("services", current.includes(name) ? current.filter((entry) => entry !== name) : [...current, name]);
}

const onSubmit = form.handleSubmit(async (values) => {
  busy.value = true;
  formError.value = null;
  try {
    await props.save({ ...(values as CarrierFormValues), callsign: values.callsign.toUpperCase() });
  } catch (error) {
    if (isApiError(error, "C3001")) {
      form.setFieldError("name", message(error));
      form.setFieldError("callsign", message(error));
    } else if (isApiError(error, "C1002")) {
      form.setFieldError("ownerId", message(error));
    } else {
      formError.value = message(error);
    }
  } finally {
    busy.value = false;
  }
});
</script>
