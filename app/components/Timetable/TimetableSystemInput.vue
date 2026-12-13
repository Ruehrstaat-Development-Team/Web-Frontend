<template>
  <AutocompleteRoot v-model="system" v-model:open="open" ignore-filter :class="cn('min-w-0', props.class)">
    <AutocompleteAnchor as-child>
      <AutocompleteInput v-bind="attrs" :class="inputClass" :maxlength="MAX_SYSTEM_NAME" spellcheck="false" autocapitalize="off" />
    </AutocompleteAnchor>
    <AutocompletePortal>
      <AutocompleteContent
        v-if="suggestions.length"
        position="popper"
        :side-offset="4"
        class="z-50 max-h-64 w-(--reka-combobox-trigger-width) overflow-y-auto border bg-popover text-popover-foreground shadow-md"
      >
        <AutocompleteViewport class="p-1">
          <AutocompleteItem
            v-for="name in suggestions"
            :key="name"
            :value="name"
            class="cursor-default truncate px-2 py-1.5 text-sm outline-none select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground"
          >
            {{ name }}
          </AutocompleteItem>
        </AutocompleteViewport>
      </AutocompleteContent>
    </AutocompletePortal>
  </AutocompleteRoot>
</template>

<script lang="ts" setup>
import { AutocompleteAnchor, AutocompleteContent, AutocompleteInput, AutocompleteItem, AutocompletePortal, AutocompleteRoot, AutocompleteViewport } from "reka-ui";
import { watchDebounced } from "@vueuse/core";
import type { HTMLAttributes } from "vue";
import { inputClass } from "@/components/ui/input";
import { cn } from "@/lib/utils";

// A system's name, with the names spansh knows suggested while typing. Any text is kept: spansh
// checks it when it plots.
defineOptions({ inheritAttrs: false });

const props = defineProps<{ class?: HTMLAttributes["class"] }>();
const system = defineModel<string>({ required: true });
const attrs = useAttrs();

const MAX_SYSTEM_NAME = 128;

const { $api } = useNuxtApp();
const timetableApi = timetableRepository($api);
const open = ref(false);
const suggestions = ref<string[]>([]);

// Only while the list is open: a picked or prefilled name needs no suggestions.
watchDebounced(
  system,
  async (value) => {
    const text = value.trim();
    if (!open.value || text.length < 2) {
      suggestions.value = [];
      return;
    }
    let found: string[] = [];
    try {
      found = await timetableApi.searchSystems(text);
    } catch {
      // Typing the whole name works without suggestions.
    }
    if (system.value.trim() === text) suggestions.value = found;
  },
  { debounce: 250 }
);
</script>
