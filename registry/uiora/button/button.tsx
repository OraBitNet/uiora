"use client";

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { LoaderCircle } from "lucide-react";
import { cx } from "../lib/cx";
import styles from "./button.module.css";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Visual weight. One primary action per surface. */
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Shows a spinner, blocks interaction, and keeps focus via aria-disabled. */
  loading?: boolean;
  /** Render the single child element instead of a <button>. */
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      className,
      variant = "primary",
      size = "md",
      loading = false,
      asChild = false,
      disabled,
      onClick,
      children,
      ...props
    },
    ref,
  ) {
    const Component = asChild ? Slot : "button";

    return (
      <Component
        ref={ref}
        className={cx(styles.button, styles[variant], styles[size], className)}
        disabled={disabled}
        data-loading={loading ? "" : undefined}
        aria-busy={loading || undefined}
        {...props}
        aria-disabled={loading ? true : props["aria-disabled"]}
        onClick={loading ? (event) => event.preventDefault() : onClick}
      >
        {asChild ? (
          children
        ) : (
          <>
            {loading ? (
              <LoaderCircle
                aria-hidden="true"
                className={styles.spinner}
                size={16}
                strokeWidth={1.75}
              />
            ) : null}
            {children}
          </>
        )}
      </Component>
    );
  },
);
