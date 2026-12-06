<template>
  <Dialog :open="!!request" @update:open="(open) => !open && !busy && close()">
    <DialogContent class="max-w-md">
      <DialogHeader>
        <HudSectionLabel code="CONFIRM">{{ $t("confirm.label") }}</HudSectionLabel>
        <DialogTitle>{{ request?.title }}</DialogTitle>
        <DialogDescription>{{ request?.description }}</DialogDescription>
      </DialogHeader>
      <HudAlert v-if="error" variant="error">{{ error }}</HudAlert>
      <DialogFooter class="gap-2">
        <Button type="button" variant="ghost" :disabled="busy" @click="close()">{{ $t("common.cancel") }}</Button>
        <Button type="button" :variant="request?.destructive ? 'destructive' : 'primary'" :disabled="busy" @click="confirm">
          <LucideLoaderCircle v-if="busy" class="animate-spin" />
          {{ request?.confirmLabel }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

<script lang="ts" setup>
export type ConfirmRequest = {
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  /** Resolves true when done; false keeps the dialog open (e.g. re-authentication cancelled). */
  action: () => Promise<boolean>;
};

const request = defineModel<ConfirmRequest | null>({ required: true });
const { message } = useApiError();
const busy = ref(false);
const error = ref<string | null>(null);

watch(request, () => (error.value = null));

function close() {
  request.value = null;
}

async function confirm() {
  if (!request.value) return;
  busy.value = true;
  error.value = null;
  try {
    if (await request.value.action()) close();
  } catch (err) {
    error.value = message(err);
  } finally {
    busy.value = false;
  }
}
</script>
