import { type VariantProps, cva } from "class-variance-authority";
import { Slot } from "radix-ui";
import type { ButtonHTMLAttributes, Ref } from "react";

import { Button as ShadcnButton } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import "@/components/ui/8bit/styles/retro.css";

export const buttonVariants = cva("stone-btn", {
  variants: {
    font: {
      normal: "",
      retro: "retro",
    },
    variant: {
      default: "stone-btn-primary",
      destructive: "stone-btn-danger",
      outline: "",
      secondary: "",
      rune: "stone-btn-rune",
      accent: "stone-btn-accent",
      success: "stone-btn-success",
      ghost: "stone-btn-plate",
      link: "text-primary underline-offset-4 hover:underline",
    },
    size: {
      default: "",
      sm: "stone-btn-compact",
      lg: "",
      icon: "stone-btn-compact",
    },
  },
  defaultVariants: {
    variant: "default",
    size: "default",
  },
});

export interface BitButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

const SHADCN_VARIANT_MAP: Record<
  NonNullable<BitButtonProps["variant"]>,
  "default" | "destructive" | "outline" | "secondary" | "ghost" | "link"
> = {
  default: "default",
  destructive: "destructive",
  outline: "outline",
  secondary: "secondary",
  rune: "outline",
  accent: "default",
  success: "secondary",
  ghost: "ghost",
  link: "link",
};

function Button({
  asChild = false,
  children,
  className,
  font,
  size,
  variant = "default",
  ...props
}: BitButtonProps) {
  const resolvedVariant = variant ?? "default";
  const stoneClasses =
    resolvedVariant === "link"
      ? ""
      : buttonVariants({ variant: resolvedVariant, size });

  return (
    <ShadcnButton
      {...props}
      className={cn(
        "relative inline-flex items-center justify-center gap-1.5 rounded-none border-none",
        size === "icon" && "mx-1 my-0",
        font !== "normal" && "retro",
        stoneClasses,
        className
      )}
      size={size}
      variant={SHADCN_VARIANT_MAP[resolvedVariant]}
      asChild={asChild}
    >
      {asChild ? <Slot.Slottable>{children}</Slot.Slottable> : children}
    </ShadcnButton>
  );
}

export { Button };
