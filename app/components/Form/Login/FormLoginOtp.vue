<template>
  <form class="grid gap-4" novalidate @submit.prevent="emit('submit')">
    <div class="space-y-2">
      <HudSectionLabel>{{ $t("login-otp.label") }}</HudSectionLabel>
      <p class="text-sm text-muted-foreground">{{ $t("login-otp.description") }}</p>
    </div>
    <div class="grid gap-2">
      <Label for="login-otp">{{ $t("login-otp.code") }}</Label>
      <Input id="login-otp" ref="otpInput" v-model="code" autocomplete="one-time-code" spellcheck="false" autocapitalize="off" class="hud-readout tracking-[0.3em]" />
      <p class="text-xs text-muted-foreground">{{ $t("login-otp.backup-hint") }}</p>
    </div>
    <HudAlert v-if="error" variant="error">{{ error }}</HudAlert>
    <Button type="submit" variant="primary" :disabled="busy || !code.trim()">
      <LucideLoaderCircle v-if="busy" class="animate-spin" />
      {{ $t("login-otp.verify") }}
    </Button>
    <Button type="button" variant="tertiary" @click="emit('back')">{{ $t("login-otp.back") }}</Button>
  </form>
</template>

<script lang="ts" setup>
// Second sign-in step (password or Discord login): a TOTP code or a backup code.
const code = defineModel<string>({ required: true });
defineProps<{ busy: boolean; error: string | null }>();
const emit = defineEmits<{ submit: []; back: [] }>();

const otpInput = ref<{ $el?: HTMLInputElement } | null>(null);
onMounted(() => otpInput.value?.$el?.focus());
</script>
