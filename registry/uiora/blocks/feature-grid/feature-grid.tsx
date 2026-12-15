import type { HTMLAttributes } from "react";
import { Badge } from "../../badge/badge";
import { Button } from "../../button/button";
import { cx } from "../../lib/cx";
import { featureGridSample, type FeatureGridItem } from "./feature-grid.data";
import styles from "./feature-grid.module.css";

export interface FeatureGridProps extends HTMLAttributes<HTMLElement> {
  eyebrow?: string;
  title?: string;
  description?: string;
  features?: readonly FeatureGridItem[];
  actionLabel?: string;
}

export function FeatureGrid({
  eyebrow = "uiora blocks",
  title = "Build the page, not the plumbing",
  description = "A responsive feature section composed from Badge and Button, ready to drop into a product page.",
  features = featureGridSample,
  actionLabel = "Browse components",
  className,
  ...props
}: FeatureGridProps) {
  return (
    <section className={cx(styles.featureGrid, className)} {...props}>
      <header className={styles.head}>
        <Badge size="sm" pill tone="neutral">
          {eyebrow}
        </Badge>
        <h2 className={styles.title}>{title}</h2>
        <p className={styles.description}>{description}</p>
      </header>
      <div className={styles.grid}>
        {features.map((feature) => (
          <article key={feature.title} className={styles.card}>
            <Badge size="sm" tone="info">
              {feature.tag}
            </Badge>
            <h3 className={styles.cardTitle}>{feature.title}</h3>
            <p className={styles.cardDescription}>{feature.description}</p>
          </article>
        ))}
      </div>
      <footer className={styles.footer}>
        <Button>{actionLabel}</Button>
        <span className={styles.note}>Free and Pro entries share the same install flow.</span>
      </footer>
    </section>
  );
}
