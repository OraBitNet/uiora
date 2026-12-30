import { useState } from "react";
import { TicketTear } from "../../registry/uiora/ticket-tear/ticket-tear";
import "./ticket-tear.demo.css";

function BrandMark() {
  return (
    <svg
      className="tt-mark"
      aria-hidden="true"
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth="5.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9 48V29C9 15 19 7 32 7s23 8 23 22v19" />
      <path d="M20 48V31c0-8 5-13 12-13s12 5 12 13v17" />
      <path d="M32 38v10" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5 14 8.5 17.5 19 6.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ResetIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M3.99 2v3.13c0 .3.37.43.56.2A9 9 0 1 1 2 12M2.26 8.67 2 10m.03 3.54.27 1.18m1.52 3.27.78 1.02m2.82 2.35c.36.2.72.39 1.1.55"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function TicketTearDemo() {
  const [torn, setTorn] = useState(false);

  return (
    <div className="tt-demo">
      <TicketTear
        className="tt-ticket"
        torn={torn}
        onTornChange={setTorn}
        stubWidth={96}
        label="Tear off stub to check in"
        stub={
          <>
            <span className="tt-stub-label">Pull down</span>
            <span className="tt-stub-value">Row F</span>
            <span className="tt-stub-value">Seat 12</span>
          </>
        }
      >
        <div className="tt-body">
          <div className="tt-head">
            <BrandMark />
            <time className="tt-date" dateTime="2026-10-14">
              Oct 14, 2026
            </time>
          </div>
          <p className="tt-title">Northline Conf</p>
          <p className="tt-venue">Teatro Tivoli, Lisbon</p>
          <dl className="tt-meta">
            <div>
              <dt>Guest</dt>
              <dd>Emma Collins</dd>
            </div>
            <div>
              <dt>Doors</dt>
              <dd>18:30</dd>
            </div>
          </dl>
        </div>
      </TicketTear>

      <div className="tt-footer">
        {torn ? (
          <span className="tt-done">
            <CheckIcon />
            Checked in
          </span>
        ) : null}
        <button
          type="button"
          className="tt-reset"
          disabled={!torn}
          onClick={() => setTorn(false)}
        >
          <ResetIcon />
          New ticket
        </button>
      </div>
    </div>
  );
}
