<template>
  <div ref="root" :class="cn('relative flex w-full max-w-72 items-center gap-1 has-[input:disabled]:opacity-50', props.class)" :style="attrs.style as StyleValue">
    <template v-for="(cell, index) in cells" :key="index">
      <span v-if="index === 3" aria-hidden="true" class="hud-readout w-3 shrink-0 text-center text-base text-muted-foreground">-</span>
      <span data-cell aria-hidden="true" :class="cellClass(cell)">
        {{ cell.char }}
        <span
          v-if="cell.caret"
          :class="[
            'pointer-events-none absolute top-1/2 h-5 w-0.5 -translate-y-1/2 animate-caret-blink bg-highlight',
            cell.caret === 'center' ? 'left-1/2 -translate-x-1/2' : cell.caret === 'before' ? 'left-1' : 'right-1',
          ]"
        />
      </span>
    </template>
    <!-- The real field lies invisibly over the cells, so labels, paste, autofill and the mobile keyboard work as usual. -->
    <input
      ref="input"
      v-bind="inputAttrs"
      :value="characters"
      type="text"
      autocomplete="off"
      autocapitalize="characters"
      spellcheck="false"
      class="absolute inset-0 size-full cursor-text appearance-none border-0 bg-transparent p-0 font-mono text-base text-transparent caret-transparent outline-none selection:bg-transparent selection:text-transparent"
      @beforeinput="onBeforeInput"
      @input="onInput"
      @compositionstart="composing = true"
      @compositionend="onCompositionEnd"
      @paste="onPaste"
      @copy="onCopy($event, false)"
      @cut="onCopy($event, true)"
      @pointerdown="onPointerDown"
      @click="onClick"
      @focus="onFocus"
      @blur="focused = false"
      @select="syncSelection"
      @keyup="syncSelection"
    />
  </div>
</template>

<script lang="ts" setup>
import type { HTMLAttributes, StyleValue } from "vue";
import { useEventListener } from "@vueuse/core";
import { cn } from "@/lib/utils";

defineOptions({ inheritAttrs: false });

const props = defineProps<{
  modelValue?: string;
  class?: HTMLAttributes["class"];
}>();
const emit = defineEmits<{ "update:modelValue": [value: string] }>();

const attrs = useAttrs();
// vee-validate's onInput/onChange would read the field's raw text (without the dash); the value goes out through update:modelValue only.
const inputAttrs = computed(() => {
  const { class: _class, style: _style, onInput: _onInput, onChange: _onChange, ...rest } = attrs;
  return rest;
});
const invalid = computed(() => attrs["aria-invalid"] === true || attrs["aria-invalid"] === "true");

const LENGTH = CARRIER_CALLSIGN_LENGTH;
const root = useTemplateRef<HTMLElement>("root");
const input = useTemplateRef<HTMLInputElement>("input");

/** What the field holds: the callsign's letters and digits, without the dash. */
const characters = ref(callsignCharacters(props.modelValue));
const focused = ref(false);
const composing = ref(false);
const selection = ref<[number, number]>([0, 0]);
let pointerType = "";

function onPointerDown(event: PointerEvent) {
  pointerType = event.pointerType;
}

watch(
  () => props.modelValue,
  (value) => {
    const next = callsignCharacters(value);
    if (next !== characters.value) characters.value = next;
  }
);

type Cell = { char: string; selected: boolean; caret: "center" | "before" | "after" | null; extra: boolean };

/** Six cells; a stored callsign that is too long keeps its extra characters visible, marked as wrong. */
const cells = computed<Cell[]>(() => {
  const value = characters.value;
  const count = Math.max(LENGTH, value.length);
  const [start, end] = selection.value;
  return Array.from({ length: count }, (_, index) => {
    const char = value[index] ?? "";
    const selected = focused.value && start !== end && index >= start && index < end;
    let caret: Cell["caret"] = null;
    if (focused.value && start === end) {
      if (index === start) caret = char ? "before" : "center";
      else if (start === count && index === count - 1) caret = "after";
    }
    return { char, selected, caret, extra: index >= LENGTH };
  });
});

function cellClass(cell: Cell) {
  const active = cell.selected || !!cell.caret;
  return cn(
    "hud-readout relative flex h-10 min-w-0 flex-1 items-center justify-center border-b-2 border-input bg-muted/60 text-base font-medium text-foreground transition-colors",
    focused.value && "border-highlight/40",
    active && "border-highlight bg-muted",
    cell.selected && "bg-primary/25",
    invalid.value && "border-destructive",
    cell.extra && "text-destructive"
  );
}

function syncSelection() {
  const el = input.value;
  if (!el || document.activeElement !== el) return;
  selection.value = [el.selectionStart ?? 0, el.selectionEnd ?? 0];
}
useEventListener(document, "selectionchange", syncSelection);

function setValue(next: string, start: number, end = start) {
  characters.value = next;
  const el = input.value;
  if (el) {
    if (el.value !== next) el.value = next;
    if (document.activeElement === el) el.setSelectionRange(start, end);
  }
  syncSelection();
  const formatted = formatCallsign(next);
  if (formatted !== props.modelValue) emit("update:modelValue", formatted);
}

/** Takes whatever the browser put in the field and turns it back into at most six letters and digits. */
function commit(el: HTMLInputElement) {
  const before = characters.value;
  let next = callsignCharacters(el.value);
  let caret = callsignCharacters(el.value.slice(0, el.selectionStart ?? el.value.length)).length;
  // A stored callsign that is too long may shrink, but nothing grows past six.
  const limit = Math.max(LENGTH, before.length);
  if (next.length > limit) {
    // Typing into a full field overwrites the characters after the caret, like the cells suggest.
    const overflow = next.length - limit;
    next = (next.slice(0, caret) + next.slice(caret + overflow)).slice(0, limit);
    caret = Math.min(caret, next.length);
  }
  setValue(next, caret);
}

function onBeforeInput(event: InputEvent) {
  if (composing.value || event.isComposing) return;
  // A dash, space or symbol is ignored instead of replacing a selected character.
  if (event.inputType === "insertText" && event.data !== null && !callsignCharacters(event.data)) event.preventDefault();
}

function onInput(event: Event) {
  if (composing.value || (event as InputEvent).isComposing) return;
  commit(event.target as HTMLInputElement);
}

function onCompositionEnd(event: CompositionEvent) {
  composing.value = false;
  commit(event.target as HTMLInputElement);
}

/** A whole callsign (with or without the dash) replaces the field; a part goes in at the caret. */
function onPaste(event: ClipboardEvent) {
  const pasted = callsignCharacters(event.clipboardData?.getData("text"));
  event.preventDefault();
  if (!pasted) return;
  if (pasted.length >= LENGTH) {
    const next = pasted.slice(0, LENGTH);
    setValue(next, next.length);
    return;
  }
  const el = event.target as HTMLInputElement;
  const value = characters.value;
  const start = el.selectionStart ?? value.length;
  const end = el.selectionEnd ?? start;
  const next = (value.slice(0, start) + pasted + value.slice(end)).slice(0, Math.max(LENGTH, value.length));
  setValue(next, Math.min(start + pasted.length, next.length));
}

/** Copying the whole field copies the callsign with its dash. */
function onCopy(event: ClipboardEvent, cut: boolean) {
  const el = event.target as HTMLInputElement;
  const value = characters.value;
  const start = el.selectionStart ?? 0;
  const end = el.selectionEnd ?? 0;
  if (start === end || !event.clipboardData) return;
  event.preventDefault();
  event.clipboardData.setData("text/plain", start === 0 && end >= value.length ? formatCallsign(value) : value.slice(start, end));
  if (cut) setValue(value.slice(0, start) + value.slice(end), start);
}

/** The cell under the pointer; a click on the dash counts for the cell after it. */
function cellAt(x: number): number {
  const rects = [...(root.value?.querySelectorAll<HTMLElement>("[data-cell]") ?? [])].map((cell) => cell.getBoundingClientRect());
  const index = rects.findIndex((rect) => x < rect.right);
  return index === -1 ? rects.length - 1 : index;
}

/** The field's own text is invisible, so a click puts the caret by cell: a filled cell is selected and typing replaces it. */
function onClick(event: MouseEvent) {
  const el = input.value;
  // Double and triple clicks select everything; a dragged selection stays.
  if (!el || event.detail > 1 || el.selectionStart !== el.selectionEnd) return;
  const length = characters.value.length;
  const index = Math.min(cellAt(event.clientX), length);
  // Touch gets a plain caret: a selection would bring up the selection handles.
  if (index < length && pointerType !== "touch") el.setSelectionRange(index, index + 1);
  else el.setSelectionRange(index, index);
  syncSelection();
}

function onFocus() {
  focused.value = true;
  syncSelection();
}
</script>
