<template>
  <ul class="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
    <li class="flex items-center gap-2"><ColonisationSwatch layer="provided" />{{ $t("colonisation.provided") }}</li>
    <li class="flex items-center gap-2"><ColonisationSwatch layer="carriers" />{{ $t("colonisation.on-carriers") }}</li>
    <li class="flex items-center gap-2"><ColonisationSwatch layer="ships" />{{ $t("colonisation.in-ships") }}</li>
  </ul>
</template>
