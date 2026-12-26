/**
 * HoloCard 演示（预览专用，不进 registry files）。
 */
import { HoloCard } from "../../registry/uiora/holo-card/holo-card";
import "./holo-card.demo.css";

function FaceFront() {
  return (
    <div className="hc-face hc-front">
      <div className="hc-top">
        <span className="hc-mark" aria-hidden="true" />
        <span className="hc-chip">Member</span>
      </div>
      <span className="hc-orb" aria-hidden="true" />
      <div className="hc-person">
        <p className="hc-name">Jasmine Brooks</p>
        <p className="hc-role">Design lead</p>
      </div>
      <div className="hc-meta">
        <div><span>Member since</span><strong>2023</strong></div>
        <div><span>Shipped</span><strong>148</strong></div>
      </div>
    </div>
  );
}

function FaceBack() {
  return (
    <div className="hc-face hc-back">
      <span className="hc-back-glow" aria-hidden="true" />
      <div className="hc-back-center">
        <span className="hc-mark hc-mark-large" aria-hidden="true" />
        <p className="hc-back-title">UIOra</p>
        <p className="hc-back-copy">Founding member, March 2023</p>
      </div>
      <span className="hc-back-link">ui.orabit.net/jasmine</span>
    </div>
  );
}

export function MemberCard() {
  return (
    <div className="hc-demo">
      <HoloCard
        front={<FaceFront />}
        back={<FaceBack />}
        label="Jasmine Brooks, UIOra member card"
        maxTilt={14}
        intensity={1}
      />
    </div>
  );
}
