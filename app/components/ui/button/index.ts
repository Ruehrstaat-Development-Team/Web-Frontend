import { cva, type VariantProps } from "class-variance-authority";

export { default as Button } from "./Button.vue";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer font-headline text-sm font-semibold tracking-[-0.005em] transition-[color,background-color,border-color,opacity] duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        // Neutral tonal button.
        default: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        // Main call to action: solid Ruehrstaat Yellow with dark ink.
        primary: "bg-primary text-primary-foreground hover:bg-primary-strong",
        // Outlined brand button.
        secondary: "border border-highlight/35 bg-transparent text-highlight hover:border-highlight hover:bg-primary/12",
        // Inline text action without decorative brackets.
        tertiary: "font-medium text-highlight hover:text-foreground underline-offset-4 hover:underline",
        destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline: "border border-border bg-transparent text-foreground hover:bg-accent hover:text-accent-foreground",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "h-auto! px-0! font-sans text-sm font-medium text-highlight underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4",
        sm: "h-8 px-3 text-xs",
        lg: "h-11 px-6 text-sm",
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
