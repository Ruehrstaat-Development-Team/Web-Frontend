import type { VariantProps } from "class-variance-authority";
import { cva } from "class-variance-authority";

export { default as Badge } from "./Badge.vue";

// "Tactical chips": small, high-contrast uppercase blocks.
export const badgeVariants = cva(
  "inline-flex items-center gap-1 whitespace-nowrap px-2 py-0.5 font-headline text-[0.625rem] leading-4 font-semibold uppercase tracking-[0.15em] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-3",
  {
    variants: {
      variant: {
        default: "bg-primary/15 text-highlight",
        solid: "bg-primary text-primary-foreground",
        secondary: "bg-secondary text-secondary-foreground",
        destructive: "bg-destructive-container text-destructive-container-foreground",
        success: "bg-success/15 text-success",
        warning: "bg-warning/15 text-warning",
        outline: "border border-border text-muted-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export type BadgeVariants = VariantProps<typeof badgeVariants>;
