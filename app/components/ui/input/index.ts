export { default as Input } from "./Input.vue";

/** The look of a text field, for inputs other components render. */
export const inputClass =
  "flex h-10 w-full border-0 border-b border-l-2 border-input bg-muted/60 px-3 py-2 text-sm text-foreground transition-[background-color,border-color,box-shadow] file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground/70 focus-visible:outline-none focus-visible:border-highlight focus-visible:bg-muted focus-visible:shadow-[inset_0_-1px_0_var(--highlight)] aria-invalid:border-destructive disabled:cursor-not-allowed disabled:opacity-50";
