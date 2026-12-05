import { cva, type VariantProps } from "class-variance-authority";

export { default as Button } from "./Button.vue";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer font-headline text-xs font-semibold uppercase tracking-[0.14em] transition-[color,background-color,border-color,box-shadow,filter] duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        // Neutral tonal button.
        default: "bg-secondary text-secondary-foreground hover:bg-secondary/75",
        // Main call to action: 135° violet gradient.
        primary: "hud-gradient text-primary-foreground hover:brightness-110 hover:hud-glow",
        // Ghost-bordered, glows on hover.
        secondary: "border border-primary/40 bg-transparent text-highlight hover:border-primary hover:bg-primary/10 hover:hud-glow",
        // Text-only console prompt: [ LABEL ]
        tertiary: "text-highlight hover:text-foreground before:content-['['] after:content-[']']",
        destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline: "border border-border bg-transparent hover:bg-accent hover:text-accent-foreground",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "h-auto! px-0! font-sans text-sm font-medium normal-case tracking-normal text-highlight underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-5",
        sm: "h-8 px-3 text-[0.6875rem]",
        lg: "h-12 px-8",
        icon: "size-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export type ButtonVariants = VariantProps<typeof buttonVariants>;
