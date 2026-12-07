"use client";

import * as React from "react";
import { cx } from "../lib/cx";
import styles from "./input.module.css";

export type InputSize = "sm" | "md";

export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> {
  size?: InputSize;
  /** Decorative node rendered inside the field, before the text. */
  leading?: React.ReactNode;
  /** Node rendered inside the field, after the text. May be interactive. */
  trailing?: React.ReactNode;
  /** Marks the field invalid for assistive tech and paints the error border. */
  invalid?: boolean;
  /** Class for the positioning wrapper that holds the slots. */
  containerClassName?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  function Input(
    {
      className,
      containerClassName,
      size = "md",
      leading,
      trailing,
      invalid = false,
      type = "text",
      ...props
    },
    ref,
  ) {
    return (
      <div
        className={cx(styles.field, containerClassName)}
        data-size={size}
        data-leading={leading ? "" : undefined}
        data-trailing={trailing ? "" : undefined}
      >
        {leading ? (
          <span aria-hidden="true" className={cx(styles.slot, styles.leading)}>
            {leading}
          </span>
        ) : null}
        <input
          ref={ref}
          type={type}
          className={cx(styles.input, className)}
          aria-invalid={invalid || undefined}
          {...props}
        />
        {trailing ? (
          <span className={cx(styles.slot, styles.trailing)}>{trailing}</span>
        ) : null}
      </div>
    );
  },
);
