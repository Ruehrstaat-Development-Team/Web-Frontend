<template>
  <HudPanel :title="$ts('sessions.title')" :icon="LucideMonitorSmartphone">
    <div class="grid gap-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <p class="min-w-0 flex-1 basis-56 text-sm text-muted-foreground">{{ $t("sessions.desktop-description") }}</p>
        <i18n-link :to="{ name: 'link-device' }" :class="buttonVariants({ variant: 'outline' })">
          <LucideMonitorUp />
          {{ $t("sessions.link-device") }}
        </i18n-link>
      </div>
      <HudDivider />
      <div class="flex flex-wrap items-center justify-between gap-3">
        <p class="min-w-0 flex-1 basis-56 text-sm text-muted-foreground">{{ $t("sessions.description") }}</p>
        <div class="flex gap-2">
          <template v-if="confirming">
            <Button type="button" variant="ghost" @click="confirming = false">{{ $t("common.cancel") }}</Button>
            <Button type="button" variant="destructive" :disabled="busy" @click="logoutEverywhere">
              <LucideLoaderCircle v-if="busy" class="animate-spin" />
              {{ $t("sessions.logout-all-confirm") }}
            </Button>
          </template>
          <Button v-else type="button" variant="outline" class="border-destructive/50 text-destructive hover:bg-destructive/10 hover:text-destructive" @click="confirming = true">
            <LucideLogOut />
            {{ $t("sessions.logout-all") }}
          </Button>
        </div>
      </div>
      <HudAlert v-if="error" variant="error">{{ error }}</HudAlert>
    </div>
  </HudPanel>
</template>

<script lang="ts" setup>
import { LucideMonitorSmartphone } from "@lucide/vue";
import { toast } from "vue-sonner";
import { buttonVariants } from "@/components/ui/button";

const { $ts } = useI18n();
const { logoutAll } = useAuth();
const { message } = useApiError();

const busy = ref(false);
const confirming = ref(false);
const error = ref<string | null>(null);

async function logoutEverywhere() {
  busy.value = true;
  error.value = null;
  try {
    await logoutAll();
    toast.success($ts("sessions.logged-out-all"));
  } catch (err) {
    error.value = message(err);
    busy.value = false;
  }
}
</script>
