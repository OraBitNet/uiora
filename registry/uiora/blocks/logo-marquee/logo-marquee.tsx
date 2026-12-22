"use client";

import { useId, useState } from "react";
import { Pause, Play } from "lucide-react";
import { Button } from "../../button/button";
import { logoMarqueeBrands } from "./logo-marquee.data";
import type { LogoMarqueeBrand, LogoMarqueeTone } from "./logo-marquee.data";
import styles from "./logo-marquee.module.css";

export type { LogoMarqueeBrand, LogoMarqueeTone } from "./logo-marquee.data";

export interface LogoMarqueeProps {
  title?: string;
  description?: string;
  brands?: LogoMarqueeBrand[];
  /** `color` reads each mark at full contrast; `mono` keeps every mark in the secondary text color. */
  tone?: LogoMarqueeTone;
}

function BrandMark({ brand }: { brand: LogoMarqueeBrand }) {
  return (
    <span className={styles.brandMark} aria-hidden="true">
      <svg viewBox={brand.viewBox ?? "0 0 24 24"} width="100%" height="100%" fill="currentColor" focusable="false" aria-hidden="true">
        {brand.paths.map((d, index) => (
          <path key={index} d={d} />
        ))}
      </svg>
    </span>
  );
}

function BrandList({ brands, duplicate = false }: { brands: LogoMarqueeBrand[]; duplicate?: boolean }) {
  return (
    <ul className={styles.brandList} aria-label={duplicate ? undefined : "Illustrative tool logos"} aria-hidden={duplicate || undefined}>
      {brands.map((brand, index) => (
        <li className={styles.brand} key={`${brand.name}-${index}`}>
          <BrandMark brand={brand} />
          <span className={styles.brandName}>{brand.name}</span>
        </li>
      ))}
    </ul>
  );
}

export function LogoMarquee({
  title = "Connected tools",
  description = "Design, discuss and ship with the apps you use every day.",
  brands = logoMarqueeBrands,
  tone = "color",
}: LogoMarqueeProps) {
  const titleId = useId();
  const [paused, setPaused] = useState(false);

  return (
    <section className={styles.section} data-tone={tone} aria-labelledby={titleId}>
      <div className={styles.intro}>
        <h2 id={titleId}>{title}</h2>
        <p>{description}</p>
      </div>

      <div className={styles.marquee} role="region" aria-label="Illustrative tool logos">
        <div className={`${styles.track}${paused ? ` ${styles.paused}` : ""}`}>
          <BrandList brands={brands} />
          <BrandList brands={brands} duplicate />
        </div>
      </div>

      <div className={styles.footer}>
        <Button
          variant="ghost"
          size="sm"
          className={styles.motionButton}
          aria-label={paused ? "Play logo motion" : "Pause logo motion"}
          onClick={() => setPaused((value) => !value)}
        >
          {paused ? (
            <>
              <Play size={16} aria-hidden="true" />
              Play
            </>
          ) : (
            <>
              <Pause size={16} aria-hidden="true" />
              Pause
            </>
          )}
        </Button>
        <span className={styles.motionStatus} aria-live="polite">
          {paused ? "Motion paused" : ""}
        </span>
      </div>
    </section>
  );
}

export default LogoMarquee;
