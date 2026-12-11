<template>
  <ul class="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
    <li class="flex items-center gap-2"><LogisticsSwatch layer="delivered" />{{ $t(type ? deliveredKey(type) : "logistics.delivered") }}</li>
    <li class="flex items-center gap-2"><LogisticsSwatch layer="carriers" />{{ $t("logistics.on-carriers") }}</li>
    <li class="flex items-center gap-2"><LogisticsSwatch layer="ships" />{{ $t("logistics.in-ships") }}</li>
  </ul>
</template>

<script lang="ts" setup>
defineProps<{ type?: OperationType }>();
</script>
