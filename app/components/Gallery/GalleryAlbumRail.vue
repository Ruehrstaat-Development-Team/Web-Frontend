<template>
  <nav :aria-label="$ts('albums')" class="-mx-1 overflow-x-auto px-1 pb-2">
    <ul class="flex gap-2">
      <li class="shrink-0">
        <button type="button" :class="tileClass(model === 'all')" :aria-pressed="model === 'all'" @click="model = 'all'">
          <span class="flex aspect-[16/10] w-full items-center justify-center bg-muted text-muted-foreground">
            <LucideLayoutGrid class="size-6" aria-hidden="true" />
          </span>
          <span class="flex items-baseline justify-between gap-2 px-3 py-2">
            <span class="truncate text-sm font-medium">{{ $t("all-images") }}</span>
          </span>
        </button>
      </li>

      <li v-for="album in albums" :key="album.id" class="relative shrink-0">
        <button type="button" :class="tileClass(model === album.id)" :aria-pressed="model === album.id" :title="album.description || undefined" @click="model = album.id">
          <span class="relative block aspect-[16/10] w-full overflow-hidden bg-muted">
            <img v-if="album.cover" :src="mediaUrl(album.cover.urls.thumb)" alt="" loading="lazy" decoding="async" class="size-full object-cover" />
            <LucideImages v-else class="absolute inset-0 m-auto size-6 text-muted-foreground" aria-hidden="true" />
          </span>
          <span class="flex items-baseline justify-between gap-2 px-3 py-2">
            <span class="truncate text-sm font-medium">{{ album.title }}</span>
            <span class="hud-readout shrink-0 text-xs text-muted-foreground">{{ $tn(album.imageCount) }}</span>
          </span>
        </button>
        <DropdownMenu v-if="manage">
          <DropdownMenuTrigger as-child>
            <Button variant="default" size="icon" class="absolute top-1.5 right-1.5 size-7 bg-background/80 backdrop-blur-sm" :aria-label="$ts('album.actions', { title: album.title })">
              <LucideEllipsis />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" class="w-48">
            <DropdownMenuItem @select="$emit('edit', album)">
              <LucidePen />
              {{ $t("album.edit") }}
            </DropdownMenuItem>
            <DropdownMenuItem class="text-destructive focus:text-destructive" @select="$emit('delete', album)">
              <LucideTrash2 />
              {{ $t("album.delete") }}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </li>

      <li class="shrink-0">
        <button type="button" :class="tileClass(model === 'none')" :aria-pressed="model === 'none'" @click="model = 'none'">
          <span class="flex aspect-[16/10] w-full items-center justify-center bg-muted text-muted-foreground">
            <LucideFolderX class="size-6" aria-hidden="true" />
          </span>
          <span class="flex items-baseline justify-between gap-2 px-3 py-2">
            <span class="truncate text-sm font-medium">{{ $t("no-album") }}</span>
          </span>
        </button>
      </li>

      <li v-if="manage" class="shrink-0">
        <button
          type="button"
          class="flex h-full w-36 flex-col items-center justify-center gap-2 border border-dashed border-primary/40 text-highlight transition-colors hover:border-primary hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          @click="$emit('create')"
        >
          <LucidePlus class="size-5" aria-hidden="true" />
          <span class="hud-label">{{ $t("album.create") }}</span>
        </button>
      </li>
    </ul>
  </nav>
</template>

<script lang="ts" setup>
// Album filter: all images, one album, or the images without an album. Staff also manage the albums here.
defineProps<{ albums: GalleryAlbum[]; manage?: boolean }>();
defineEmits<{ create: []; edit: [album: GalleryAlbum]; delete: [album: GalleryAlbum] }>();
/** "all", "none" or an album ID. */
const model = defineModel<string>({ required: true });

const mediaUrl = useMediaUrl();

function tileClass(active: boolean) {
  return [
    "flex w-44 flex-col overflow-hidden bg-card text-left transition-colors hud-chamfer-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
    active ? "bg-primary/15 text-highlight shadow-[inset_0_-2px_0_var(--primary)]" : "hover:bg-surface-bright",
  ];
}
</script>
