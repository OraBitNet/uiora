/**
 * CookieConsent 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { CookieConsent } from "../../registry/uiora/cookie-consent/cookie-consent";
import type { CookieConsentValue } from "../../registry/uiora/cookie-consent/cookie-consent";

export function CookiePrompt() {
  const [consent, setConsent] = React.useState<CookieConsentValue | null>(null);

  return (
    <div className="s-msg-canvas">
      <div className="s-msg-cookie-demo">
        <div className="s-msg-cookie-stage">
          <div className="s-msg-cookie">
            <div className="s-msg-wire-top" aria-hidden="true">
              <span className="s-msg-wire-logo" />
              <span className="s-msg-wire-nav" />
              <span className="s-msg-wire-nav" />
              <span className="s-msg-wire-nav" />
              <span className="s-msg-wire-avatar" />
            </div>
            <div className="s-msg-wire-main" aria-hidden="true">
              <span className="s-msg-wire-title" />
              <span className="s-msg-wire-sub" />
              <div className="s-msg-wire-blocks">
                <span className="s-msg-wire-block" />
                <span className="s-msg-wire-block" />
                <span className="s-msg-wire-block" />
                <span className="s-msg-wire-block is-wide" />
              </div>
            </div>
            <CookieConsent
              strategy="absolute"
              position="bottom"
              value={consent}
              onChange={next => setConsent(next)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
