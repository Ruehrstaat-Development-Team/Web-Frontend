<template>
  <div class="flex h-full flex-col bg-card hud-chamfer" aria-hidden="true">
    <Skeleton class="h-28 w-full rounded-none" />
    <div class="grid gap-4 p-5">
      <Skeleton class="h-5 w-2/3 rounded-none" />
      <Skeleton class="h-3 w-1/4 rounded-none" />
      <div class="grid grid-cols-2 gap-3">
        <Skeleton v-for="n in 4" :key="n" class="h-8 rounded-none" />
      </div>
    </div>
  </div>
</template>
