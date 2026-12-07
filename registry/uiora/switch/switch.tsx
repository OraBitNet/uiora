"use client";

import * as React from "react";
import * as SwitchPrimitive from "@radix-ui/react-switch";
import { cx } from "../lib/cx";
import styles from "./switch.module.css";

export interface SwitchProps
  extends React.ComponentPropsWithoutRef<typeof SwitchPrimitive.Root> {
  label?: React.ReactNode;
  description?: React.ReactNode;
  /** Lays the label beside the control instead of under it. */
  align?: "start" | "end";
}

export const Switch = React.forwardRef<
  React.ComponentRef<typeof SwitchPrimitive.Root>,
  SwitchProps
>(function Switch(
  { className, label, description, align = "start", id, ...props },
  ref,
) {
  const autoId = React.useId();
  const controlId = id ?? autoId;
  const descriptionId = description ? `${controlId}-description` : undefined;

  const control = (
    <SwitchPrimitive.Root
      ref={ref}
      id={controlId}
      className={cx(styles.root, className)}
      aria-describedby={descriptionId}
      {...props}
    >
      <SwitchPrimitive.Thumb className={styles.thumb} />
    </SwitchPrimitive.Root>
  );

  if (!label && !description) {
    return control;
  }

  return (
    <div className={cx(styles.row, align === "end" && styles.rowEnd)}>
      {align === "start" ? control : null}
      <label className={styles.label} htmlFor={controlId}>
        {label}
        {description ? (
          <span className={styles.description} id={descriptionId}>
            {description}
          </span>
        ) : null}
      </label>
      {align === "end" ? control : null}
    </div>
  );
});
