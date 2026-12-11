<template>
  <form class="grid gap-4" novalidate @submit.prevent="save">
    <div class="grid gap-2">
      <Label for="gallery-edit-title">{{ $t("form.title") }}</Label>
      <Input id="gallery-edit-title" v-model="title" maxlength="120" autocomplete="off" :aria-invalid="!!fieldErrors.title || undefined" />
      <p v-if="fieldErrors.title" class="text-xs text-destructive">{{ fieldErrors.title }}</p>
    </div>
    <div class="grid gap-2">
      <Label for="gallery-edit-description">{{ $t("form.description") }}</Label>
      <textarea id="gallery-edit-description" v-model="description" rows="4" maxlength="1000" :aria-invalid="!!fieldErrors.description || undefined" :class="TEXTAREA_CLASS" />
      <p v-if="fieldErrors.description" class="text-xs text-destructive">{{ fieldErrors.description }}</p>
      <p v-else class="hud-readout text-right text-[0.6875rem] text-muted-foreground">{{ description.length }} / 1000</p>
    </div>
    <GalleryPicker id="gallery-edit-album" v-model="albumId" :label="$ts('form.album')" :none-label="$ts('no-album')" :options="albumOptions" />
    <GalleryPicker id="gallery-edit-carrier" v-model="carrierId" :label="$ts('form.carrier')" :none-label="$ts('form.no-carrier')" :options="carrierOptions" />

    <HudAlert v-if="formError" variant="error">{{ formError }}</HudAlert>
    <div class="flex flex-wrap justify-end gap-2">
      <Button type="button" variant="ghost" :disabled="busy" @click="$emit('cancel')">{{ $t("common.cancel") }}</Button>
      <Button type="submit" variant="primary" :disabled="busy">
        <LucideLoaderCircle v-if="busy" class="animate-spin" />
        {{ $t("common.save") }}
      </Button>
    </div>
  </form>
</template>

<script lang="ts" setup>
// Title, description, album and carrier of an image. Its uploader or staff.
const props = defineProps<{ image: GalleryImage; albums: GalleryAlbum[]; carriers: Carrier[] }>();
const emit = defineEmits<{ cancel: []; saved: [image: GalleryImage] }>();

const { $api } = useNuxtApp();
const galleryApi = galleryRepository($api);
const { message } = useApiError();

const title = ref(props.image.title);
const description = ref(props.image.description);
const albumId = ref<string | null>(props.image.albumId);
const carrierId = ref<string | null>(props.image.carrier?.id ?? null);

const albumOptions = computed(() => galleryAlbumOptions(props.albums));
const carrierOptions = computed(() => galleryCarrierOptions(props.carriers, props.image.carrier));

const busy = ref(false);
const formError = ref<string | null>(null);
const fieldErrors = reactive<{ title?: string; description?: string }>({});

async function save() {
  const body: UpdateGalleryImageBody = {};
  if (title.value.trim() !== props.image.title) body.title = title.value.trim();
  if (description.value.trim() !== props.image.description) body.description = description.value.trim();
  if (albumId.value !== props.image.albumId) body.albumId = albumId.value;
  if (carrierId.value !== (props.image.carrier?.id ?? null)) body.carrierId = carrierId.value;
  if (!Object.keys(body).length) return emit("saved", props.image);

  busy.value = true;
  formError.value = null;
  fieldErrors.title = fieldErrors.description = undefined;
  try {
    emit("saved", await galleryApi.updateImage(props.image.id, body));
  } catch (error) {
    if (isApiError(error, "G1002")) fieldErrors.title = message(error);
    else if (isApiError(error, "G1003")) fieldErrors.description = message(error);
    else formError.value = message(error);
  } finally {
    busy.value = false;
  }
}
</script>
