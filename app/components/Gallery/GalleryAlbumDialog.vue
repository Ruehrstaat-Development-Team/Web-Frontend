<template>
  <Dialog :open="open" @update:open="(value) => !busy && (open = value)">
    <DialogContent class="max-w-lg">
      <DialogHeader>
        <HudSectionLabel code="ALB">{{ $t("album.label") }}</HudSectionLabel>
        <DialogTitle>{{ album ? $t("album.edit") : $t("album.create") }}</DialogTitle>
        <DialogDescription>{{ $t("album.form-description") }}</DialogDescription>
      </DialogHeader>
      <form class="grid gap-4" novalidate @submit.prevent="save">
        <div class="grid gap-2">
          <Label for="gallery-album-title">{{ $t("form.title") }}</Label>
          <Input id="gallery-album-title" v-model="title" maxlength="120" autocomplete="off" :aria-invalid="!!titleError || undefined" />
          <p v-if="titleError" class="text-xs text-destructive">{{ titleError }}</p>
        </div>
        <div class="grid gap-2">
          <Label for="gallery-album-description">{{ $t("form.description") }}</Label>
          <textarea id="gallery-album-description" v-model="description" rows="3" maxlength="1000" :class="TEXTAREA_CLASS" />
        </div>
        <HudAlert v-if="formError" variant="error">{{ formError }}</HudAlert>
        <DialogFooter class="gap-2">
          <Button type="button" variant="ghost" :disabled="busy" @click="open = false">{{ $t("common.cancel") }}</Button>
          <Button type="submit" variant="primary" :disabled="busy">
            <LucideLoaderCircle v-if="busy" class="animate-spin" />
            {{ album ? $t("common.save") : $t("album.create") }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>

<script lang="ts" setup>
// Create an album, or change its title and description. Staff only.
const props = defineProps<{ album: GalleryAlbum | null }>();
const emit = defineEmits<{ saved: [album: GalleryAlbum] }>();
const open = defineModel<boolean>("open", { required: true });

const { $api } = useNuxtApp();
const { $ts } = useI18n();
const galleryApi = galleryRepository($api);
const { message } = useApiError();

const title = ref("");
const description = ref("");
const busy = ref(false);
const titleError = ref<string | null>(null);
const formError = ref<string | null>(null);

watch(open, (isOpen) => {
  if (!isOpen) return;
  title.value = props.album?.title ?? "";
  description.value = props.album?.description ?? "";
  titleError.value = formError.value = null;
});

async function save() {
  const body = { title: title.value.trim(), description: description.value.trim() };
  if (!body.title) {
    titleError.value = $ts("album.title-required");
    return;
  }
  busy.value = true;
  titleError.value = formError.value = null;
  try {
    const saved = props.album ? await galleryApi.updateAlbum(props.album.id, body) : await galleryApi.createAlbum(body);
    open.value = false;
    emit("saved", saved);
  } catch (error) {
    if (isApiError(error, "G1004")) titleError.value = message(error);
    else formError.value = message(error);
  } finally {
    busy.value = false;
  }
}
</script>
