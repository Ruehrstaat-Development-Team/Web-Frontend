<template>
  <Card>
    <CardHeader>
      <CardTitle>{{ $t("card-titles.cargo") }}</CardTitle>
    </CardHeader>
    <CardContent>
      <DefaultProgressData :progress="carrier.cargoSpace ? ((carrier.cargoUsed ?? 0) / carrier.cargoSpace) * 100 : 0" :data-string="(carrier.cargoUsed ?? 0) + 't / ' + (carrier.cargoSpace ?? 0) + 't'" />
    </CardContent>
    <CardFooter>
      <div class="text-sm text-muted-foreground">
        {{ $t("cargo.description") }}
      </div>
    </CardFooter>
  </Card>
</template>

<script lang="ts" setup>
defineProps({
  carrier: {
    type: Object as PropType<Carrier>,
    required: true,
  },
});
</script>

<style lang="scss" scoped></style>
