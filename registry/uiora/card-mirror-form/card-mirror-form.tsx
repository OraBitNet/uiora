"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { CSSProperties, FormEvent, PointerEvent as ReactPointerEvent, RefObject } from "react";
import { Check, CreditCard, LoaderCircle, Nfc } from "lucide-react";
import { cx } from "../lib/cx";
import styles from "./card-mirror-form.module.css";

export type CardBrand = "visa" | "mastercard" | "amex" | "discover" | "unknown";
export type CardField = "number" | "name" | "expiry" | "cvc";
export type CardStatus = "idle" | "pending" | "success" | "error";

export interface CardMirrorSubmit {
  number: string;
  name: string;
  month: number;
  year: number;
  cvc: string;
  brand: CardBrand;
  last4: string;
}

export interface CardMirrorTestCard {
  label: string;
  number: string;
  name?: string;
  expiry?: string;
  cvc?: string;
}

export interface CardMirrorFormProps {
  /** Heading above the fields. An empty string leaves it out and names the form "Card details". */
  title?: string;
  /** Printed top left on the front and bottom left on the back. */
  issuer?: string;
  submitLabel?: string;
  pendingLabel?: string;
  successLabel?: string;
  namePlaceholder?: string;
  defaultValues?: Partial<Record<CardField, string>>;
  onSubmit?: (card: CardMirrorSubmit) => void | Promise<unknown>;
  onBrandChange?: (brand: CardBrand) => void;
  testCards?: CardMirrorTestCard[];
  maskNumber?: boolean;
  tilt?: boolean;
  speed?: number;
  accent?: string;
  className?: string;
  style?: CSSProperties;
}

const FIELD_LABELS: Record<CardField, string> = {
  number: "Card number",
  name: "Name on card",
  expiry: "Expiry",
  cvc: "CVC",
};

function digitsOnly(value: string) {
  return value.replace(/\D/g, "");
}

function detectBrand(value: string): CardBrand {
  const digits = digitsOnly(value);
  if (/^4/.test(digits)) return "visa";
  if (/^3[47]/.test(digits)) return "amex";
  if (/^(5[1-5]|2[2-7])/.test(digits)) return "mastercard";
  if (/^(6011|65|64[4-9])/.test(digits)) return "discover";
  return "unknown";
}

function groupsFor(brand: CardBrand): number[] {
  if (brand === "amex") return [4, 6, 5];
  return [4, 4, 4, 4];
}

function formatNumber(value: string, brand: CardBrand) {
  const digits = digitsOnly(value).slice(0, brand === "amex" ? 15 : 16);
  const groups = groupsFor(brand);
  const parts: string[] = [];
  let cursor = 0;
  for (const size of groups) {
    if (cursor >= digits.length) break;
    parts.push(digits.slice(cursor, cursor + size));
    cursor += size;
  }
  if (cursor < digits.length) parts.push(digits.slice(cursor));
  return parts.join(" ");
}

function formatExpiry(value: string) {
  const digits = digitsOnly(value).slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)} / ${digits.slice(2)}`;
}

function expiryParts(value: string) {
  const digits = digitsOnly(value).slice(0, 4);
  return { month: Number(digits.slice(0, 2) || 0), year: Number(digits.slice(2, 4) || 0) };
}

function isExpiryValid(value: string) {
  const { month, year } = expiryParts(value);
  if (month < 1 || month > 12 || String(year).length !== 2) return false;
  const now = new Date();
  const currentYear = now.getFullYear() % 100;
  const currentMonth = now.getMonth() + 1;
  return year > currentYear || (year === currentYear && month >= currentMonth);
}

function wait(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function BrandMark({ brand }: { brand: CardBrand }) {
  if (brand === "visa") return <span className={styles.brandVisa}>VISA</span>;
  if (brand === "mastercard") {
    return <span className={styles.brandMastercard} aria-hidden="true"><span /><span /></span>;
  }
  if (brand === "amex") return <span className={styles.brandAmex}>AMEX</span>;
  if (brand === "discover") return <span className={styles.brandDiscover}>DISCOVER</span>;
  return <CreditCard className={styles.brandUnknown} size={26} strokeWidth={1.5} aria-hidden="true" />;
}

export function CardMirrorForm({
  title = "Pay with card",
  issuer = "Fieldnote",
  submitLabel = "Pay $48.00",
  pendingLabel = "Processing",
  successLabel = "Paid",
  namePlaceholder = "Your name",
  defaultValues,
  onSubmit,
  onBrandChange,
  testCards,
  maskNumber = true,
  tilt = true,
  speed = 1,
  accent,
  className,
  style,
}: CardMirrorFormProps) {
  const uid = useId();
  const stageRef = useRef<HTMLDivElement>(null);
  const numberRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const expiryRef = useRef<HTMLInputElement>(null);
  const cvcRef = useRef<HTMLInputElement>(null);
  const typingToken = useRef(0);
  const [values, setValues] = useState<Record<CardField, string>>({
    number: formatNumber(defaultValues?.number ?? "", detectBrand(defaultValues?.number ?? "")),
    name: defaultValues?.name ?? "",
    expiry: formatExpiry(defaultValues?.expiry ?? ""),
    cvc: digitsOnly(defaultValues?.cvc ?? ""),
  });
  const [errors, setErrors] = useState<Partial<Record<CardField, string>>>({});
  const [focused, setFocused] = useState<CardField | null>(null);
  const [hoveredCardField, setHoveredCardField] = useState<CardField | null>(null);
  const [status, setStatus] = useState<CardStatus>("idle");
  const [failure, setFailure] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const [backOverride, setBackOverride] = useState<boolean | null>(null);
  const [reduced, setReduced] = useState(false);
  const dragState = useRef<{ startX: number; rotation: number; lastX: number; lastAt: number; velocity: number } | null>(null);
  const brand = detectBrand(values.number);
  const flipped = backOverride ?? (focused === "cvc" && brand !== "amex");
  const cardLensField = focused ?? hoveredCardField;
  const visibleDigits = maskNumber && focused !== "number" ? digitsOnly(values.number).slice(0, 4) : null;

  useEffect(() => {
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    onBrandChange?.(brand);
    if (brand !== "unknown") {
      const names: Record<CardBrand, string> = { visa: "Visa", mastercard: "Mastercard", amex: "American Express", discover: "Discover", unknown: "Card" };
      setAnnouncement(`${names[brand]} detected`);
    }
  }, [brand, onBrandChange]);

  const setField = (field: CardField, value: string) => {
    setValues(current => ({ ...current, [field]: value }));
    setErrors(current => ({ ...current, [field]: undefined }));
  };

  const validateField = (field: CardField): string | undefined => {
    const digits = digitsOnly(values.number);
    if (field === "number") {
      if (digits.length !== (brand === "amex" ? 15 : 16)) return "Enter a valid card number";
      if (brand === "unknown") return "This card type is not supported";
    }
    if (field === "name" && values.name.trim().length < 2) return "Enter the name on the card";
    if (field === "expiry" && !isExpiryValid(values.expiry)) return "Enter a valid expiry";
    if (field === "cvc" && values.cvc.length !== (brand === "amex" ? 4 : 3)) return "Enter a valid security code";
    return undefined;
  };

  const validate = () => {
    const next: Partial<Record<CardField, string>> = {};
    for (const field of ["number", "name", "expiry", "cvc"] as CardField[]) {
      const message = validateField(field);
      if (message) next[field] = message;
    }
    setErrors(next);
    return next;
  };

  const onFieldChange = (field: CardField, raw: string) => {
    if (field === "number") {
      const nextBrand = detectBrand(raw);
      const formatted = formatNumber(raw, nextBrand);
      setField("number", formatted);
      if (digitsOnly(formatted).length === (nextBrand === "amex" ? 15 : 16)) nameRef.current?.focus();
      return;
    }
    if (field === "expiry") {
      const formatted = formatExpiry(raw);
      setField("expiry", formatted);
      if (digitsOnly(formatted).length === 4 && isExpiryValid(formatted)) cvcRef.current?.focus();
      return;
    }
    setField(field, field === "cvc" ? digitsOnly(raw).slice(0, brand === "amex" ? 4 : 3) : raw);
  };

  const onBlurField = (field: CardField) => {
    setFocused(current => (current === field ? null : current));
    const message = validateField(field);
    setErrors(current => ({ ...current, [field]: message }));
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (status === "pending" || status === "success") return;
    setBackOverride(null);
    const next = validate();
    const firstInvalid = (["number", "name", "expiry", "cvc"] as CardField[]).find(field => next[field]);
    if (firstInvalid) {
      const refs: Record<CardField, RefObject<HTMLInputElement | null>> = { number: numberRef, name: nameRef, expiry: expiryRef, cvc: cvcRef };
      refs[firstInvalid].current?.focus();
      return;
    }
    const { month, year } = expiryParts(values.expiry);
    const card: CardMirrorSubmit = {
      number: digitsOnly(values.number),
      name: values.name.trim(),
      month,
      year: 2000 + year,
      cvc: values.cvc,
      brand,
      last4: digitsOnly(values.number).slice(-4),
    };
    setStatus("pending");
    setFailure("");
    setAnnouncement(pendingLabel);
    try {
      if (onSubmit) await onSubmit(card);
      else await wait(1200);
      setStatus("success");
      setAnnouncement(`${successLabel}. ${brand === "unknown" ? "Card" : brand} ending ${card.last4}.`);
    } catch (error) {
      setStatus("error");
      const message = error instanceof Error ? error.message : "Payment failed";
      setFailure(message);
      setAnnouncement(message);
    }
  };

  const runTestCard = async (card: CardMirrorTestCard) => {
    const token = ++typingToken.current;
    const delay = Math.max(8, 55 / Math.max(0.2, speed));
    setStatus("idle");
    setFailure("");
    setErrors({});
    const typedNumber = formatNumber(card.number, detectBrand(card.number));
    setValues(current => ({ ...current, number: "", name: "", expiry: "", cvc: "" }));
    numberRef.current?.focus();
    for (let index = 1; index <= typedNumber.length; index++) {
      if (token !== typingToken.current) return;
      setValues(current => ({ ...current, number: typedNumber.slice(0, index) }));
      await wait(delay);
    }
    nameRef.current?.focus();
    const name = card.name ?? "";
    for (let index = 1; index <= name.length; index++) {
      if (token !== typingToken.current) return;
      setValues(current => ({ ...current, name: name.slice(0, index) }));
      await wait(delay);
    }
    expiryRef.current?.focus();
    const expiry = formatExpiry(card.expiry ?? "1229");
    for (let index = 1; index <= expiry.length; index++) {
      if (token !== typingToken.current) return;
      setValues(current => ({ ...current, expiry: expiry.slice(0, index) }));
      await wait(delay);
    }
    cvcRef.current?.focus();
    const cvc = card.cvc ?? "123";
    for (let index = 1; index <= cvc.length; index++) {
      if (token !== typingToken.current) return;
      setValues(current => ({ ...current, cvc: cvc.slice(0, index) }));
      await wait(delay);
    }
  };

  const tiltMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const stage = stageRef.current;
    if (!stage) return;
    if (dragState.current) {
      const dx = event.clientX - dragState.current.lastX;
      dragState.current.rotation = Math.max(-180, Math.min(180, dragState.current.rotation + dx * 0.7));
      dragState.current.velocity = dx;
      dragState.current.lastX = event.clientX;
      dragState.current.lastAt = performance.now();
      stage.style.setProperty("--spin", `${dragState.current.rotation}deg`);
      return;
    }
    if (!tilt || reduced || event.pointerType !== "mouse") return;
    const rect = stage.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    stage.style.setProperty("--rx", `${(-y * 9).toFixed(2)}deg`);
    stage.style.setProperty("--ry", `${(x * 12).toFixed(2)}deg`);
  };

  const tiltLeave = () => {
    const stage = stageRef.current;
    if (!stage) return;
    stage.style.setProperty("--rx", "0deg");
    stage.style.setProperty("--ry", "0deg");
  };

  const dragStart = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    dragState.current = { startX: event.clientX, rotation: flipped ? 180 : 0, lastX: event.clientX, lastAt: performance.now(), velocity: 0 };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const dragEnd = () => {
    const state = dragState.current;
    const stage = stageRef.current;
    dragState.current = null;
    if (!state || !stage) return;
    const projected = state.rotation + state.velocity * 2;
    const back = Math.abs(projected) > 90;
    stage.style.setProperty("--spin", `${back ? 180 : 0}deg`);
    setBackOverride(back);
    window.setTimeout(() => stage.style.setProperty("--spin", ""), 520);
  };

  const printed = (field: CardField) => () => {
    const refs: Record<CardField, RefObject<HTMLInputElement | null>> = { number: numberRef, name: nameRef, expiry: expiryRef, cvc: cvcRef };
    const target = refs[field].current;
    // A click on the printed field focuses its button first; move focus on the next frame so the input wins.
    window.requestAnimationFrame(() => target?.focus({ preventScroll: true }));
  };

  const groups = groupsFor(brand);
  const digitCount = brand === "amex" ? 15 : 16;
  const numberChars = (() => {
    const digits = digitsOnly(values.number);
    const cells: Array<{ char: string; gap: boolean }> = [];
    let index = 0;
    for (const size of groups) {
      for (let offset = 0; offset < size; offset++) {
        if (index >= digitCount) break;
        const digit = digits[index];
        const masked = visibleDigits !== null && index >= 4 && index < digitCount - 4;
        cells.push({ char: digit ? (masked ? "•" : digit) : "", gap: offset === 0 && index !== 0 });
        index++;
      }
    }
    return cells;
  })();
  const expiry = expiryParts(values.expiry);

  return (
    <section className={cx(styles.root, className)} style={style} data-brand={brand} data-status={status}>
      <div className={styles.layout}>
        <div
          ref={stageRef}
          className={styles.stage}
          data-flipped={flipped || undefined}
          onPointerMove={tiltMove}
          onPointerLeave={tiltLeave}
          onPointerDown={dragStart}
          onPointerUp={dragEnd}
          onPointerCancel={dragEnd}
          aria-hidden="true"
          style={accent ? ({ "--card-accent": accent } as CSSProperties) : undefined}
        >
          <div className={styles.tilt}>
            <div className={styles.card} data-flipped={flipped || undefined}>
              <div className={`${styles.face} ${styles.front}`}>
                <span className={styles.wipe} key={brand} />
                <div className={styles.cardTop}>
                  <span className={styles.issuer}>{issuer}</span>
                  <span className={styles.mark}>{brand === "unknown" ? null : <BrandMark brand={brand} />}</span>
                </div>
                <div className={styles.chipRow}>
                  <div className={styles.chip}><span /><span /><span /></div>
                  <Nfc className={styles.contactless} size={22} strokeWidth={1.6} aria-hidden="true" />
                </div>
                <div className={styles.number} data-focus={cardLensField === "number" || undefined} onPointerEnter={() => setHoveredCardField("number")} onPointerLeave={() => setHoveredCardField(null)} onClick={printed("number")}
                  onKeyDown={event => { if (event.key === "Enter" || event.key === " ") printed("number")(); }}
                  role="presentation">
                  <span className={styles.numberValue}>
                    {numberChars.map((cell, index) => (
                      <span key={`${index}-${cell.char}`} className={cx(styles.cell, cell.gap && styles.gap, !cell.char && styles.empty)}>
                        {cell.char || "•"}
                      </span>
                    ))}
                  </span>
                </div>
                <div className={styles.cardBottom}>
                  <button type="button" tabIndex={-1} className={styles.printedField} data-focus={cardLensField === "name" || undefined} onPointerDown={event => { event.preventDefault(); event.stopPropagation(); printed("name")(); }} onPointerEnter={() => setHoveredCardField("name")} onPointerLeave={() => setHoveredCardField(null)} onClick={event => { event.stopPropagation(); printed("name")(); }}>
                    <span className={styles.printedLabel}>Card holder</span>
                    <span className={styles.printedValue}>{values.name.trim() ? values.name : "Your name"}</span>
                  </button>
                  <button type="button" tabIndex={-1} className={styles.printedField} data-focus={cardLensField === "expiry" || undefined} onPointerDown={event => { event.preventDefault(); event.stopPropagation(); printed("expiry")(); }} onPointerEnter={() => setHoveredCardField("expiry")} onPointerLeave={() => setHoveredCardField(null)} onClick={event => { event.stopPropagation(); printed("expiry")(); }}>
                    <span className={styles.printedLabel}>Expires</span>
                    <span className={styles.printedValue}>{expiry.month ? `${String(expiry.month).padStart(2, "0")}/${String(expiry.year).padStart(2, "0")}` : "MM/YY"}</span>
                  </button>
                </div>
              </div>
              <div
                className={`${styles.face} ${styles.back}`}
                onPointerEnter={() => setHoveredCardField("cvc")}
                onPointerLeave={() => setHoveredCardField(null)}
              >
                <span className={styles.stripe} />
                <div className={styles.signature} data-focus={cardLensField === "cvc" || undefined}>
                  <span className={styles.signatureName}>{values.name.trim() ? values.name : "Your name"}</span>
                  <span className={styles.cvcPrint}>{values.cvc || "•••"}</span>
                </div>
                <div className={styles.backBottom}>
                  <span className={styles.issuer}>{issuer}</span>
                  <span className={styles.mark}><BrandMark brand={brand} /></span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <form className={styles.form} onSubmit={submit} aria-label={title || "Card details"} noValidate>
          {title && <h3 className={styles.title}>{title}</h3>}
          <div className={styles.fields}>
            <label
              className={styles.field}
              data-active={cardLensField === "number" || undefined}
              onPointerEnter={() => setHoveredCardField("number")}
              onPointerLeave={() => setHoveredCardField(current => current === "number" ? null : current)}
            >
              <span className={styles.labelRow}><span>{FIELD_LABELS.number}</span><span id={`${uid}-number-error`} className={styles.error} role="alert">{errors.number}</span></span>
              <span className={styles.inputShell} data-invalid={errors.number ? true : undefined}>
                <input ref={numberRef} className={styles.input} inputMode="numeric" autoComplete="cc-number" placeholder="1234 1234 1234 1234"
                  value={values.number} aria-invalid={errors.number ? true : undefined} aria-describedby={errors.number ? `${uid}-number-error` : undefined}
                  onFocus={() => { setFocused("number"); setBackOverride(null); }} onBlur={() => onBlurField("number")}
                  onChange={event => onFieldChange("number", event.target.value)} />
                <span className={styles.inputMark}>{brand !== "unknown" ? <BrandMark brand={brand} /> : null}</span>
              </span>
            </label>
            <label
              className={styles.field}
              data-active={cardLensField === "name" || undefined}
              onPointerEnter={() => setHoveredCardField("name")}
              onPointerLeave={() => setHoveredCardField(current => current === "name" ? null : current)}
            >
              <span className={styles.labelRow}><span>{FIELD_LABELS.name}</span><span id={`${uid}-name-error`} className={styles.error} role="alert">{errors.name}</span></span>
              <span className={styles.inputShell} data-invalid={errors.name ? true : undefined}>
                <input ref={nameRef} className={styles.input} autoComplete="cc-name" placeholder={namePlaceholder} value={values.name}
                  aria-invalid={errors.name ? true : undefined} aria-describedby={errors.name ? `${uid}-name-error` : undefined}
                  onFocus={() => { setFocused("name"); setBackOverride(null); }} onBlur={() => onBlurField("name")}
                  onChange={event => onFieldChange("name", event.target.value)} />
              </span>
            </label>
            <div className={styles.row}>
              <label
                className={styles.field}
                data-active={cardLensField === "expiry" || undefined}
                onPointerEnter={() => setHoveredCardField("expiry")}
                onPointerLeave={() => setHoveredCardField(current => current === "expiry" ? null : current)}
              >
                <span className={styles.labelRow}><span>{FIELD_LABELS.expiry}</span><span id={`${uid}-expiry-error`} className={styles.error} role="alert">{errors.expiry}</span></span>
                <span className={styles.inputShell} data-invalid={errors.expiry ? true : undefined}>
                  <input ref={expiryRef} className={styles.input} inputMode="numeric" autoComplete="cc-exp" placeholder="MM / YY" value={values.expiry}
                    aria-invalid={errors.expiry ? true : undefined} aria-describedby={errors.expiry ? `${uid}-expiry-error` : undefined}
                    onFocus={() => { setFocused("expiry"); setBackOverride(null); }} onBlur={() => onBlurField("expiry")}
                    onChange={event => onFieldChange("expiry", event.target.value)} />
                </span>
              </label>
              <label
                className={styles.field}
                data-active={cardLensField === "cvc" || undefined}
                onPointerEnter={() => setHoveredCardField("cvc")}
                onPointerLeave={() => setHoveredCardField(current => current === "cvc" ? null : current)}
              >
                <span className={styles.labelRow}><span className={styles.labelMain}>{FIELD_LABELS.cvc}<span className={styles.backHint}>On the back</span></span><span id={`${uid}-cvc-error`} className={styles.error} role="alert">{errors.cvc}</span></span>
                <span className={styles.inputShell} data-invalid={errors.cvc ? true : undefined}>
                  <input ref={cvcRef} className={styles.input} inputMode="numeric" autoComplete="cc-csc" placeholder={brand === "amex" ? "1234" : "123"} value={values.cvc}
                    aria-invalid={errors.cvc ? true : undefined} aria-describedby={errors.cvc ? `${uid}-cvc-error` : undefined}
                    onFocus={() => { setFocused("cvc"); setBackOverride(null); }} onBlur={() => onBlurField("cvc")}
                    onChange={event => onFieldChange("cvc", event.target.value)} />
                </span>
              </label>
            </div>
          </div>
          {testCards && testCards.length > 0 && (
            <div className={styles.testCards} role="group" aria-label="Test cards">
              <span className={styles.testCardsLabel}>Test cards</span>
              {testCards.map(card => (
                <button key={card.label} type="button" className={styles.testCard} onClick={() => void runTestCard(card)}>{card.label}</button>
              ))}
            </div>
          )}
          <button type="submit" className={styles.submit} disabled={status === "pending" || status === "success"} data-status={status}>
            {status === "pending" && <LoaderCircle size={16} strokeWidth={1.8} className={styles.spinner} aria-hidden="true" />}
            {status === "success" && <Check size={16} strokeWidth={2} aria-hidden="true" />}
            <span>{status === "pending" ? pendingLabel : status === "success" ? successLabel : submitLabel}</span>
          </button>
          {failure && <p className={styles.failure} role="alert">{failure}</p>}
        </form>
      </div>
      <p className={styles.srOnly} role="status" aria-live="polite">{announcement}</p>
    </section>
  );
}
