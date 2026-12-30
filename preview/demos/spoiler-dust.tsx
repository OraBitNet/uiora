import { useState } from "react";
import { EyeClosed } from "lucide-react";
import {
  Spoiler,
  SpoilerDust,
} from "../../registry/uiora/spoiler-dust/spoiler-dust";
import "./spoiler-dust.demo.css";

export function SpoilerDustDemo() {
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const toggle = (id: string, next: boolean) =>
    setRevealed((current) => ({ ...current, [id]: next }));
  const count = Object.values(revealed).filter(Boolean).length;

  return (
    <SpoilerDust className="sdemo-root">
      <section className="sdemo-chat" aria-label="Conversation with Chloe Nguyen">
        <header className="sdemo-head">
          <img
            className="sdemo-avatar"
            src="/media/people/chloe-nguyen.webp"
            alt=""
            width="32"
            height="32"
          />
          <span className="sdemo-who">
            <strong>Chloe Nguyen</strong>
            <small>Planning Sam’s birthday</small>
          </span>
        </header>

        <div className="sdemo-thread">
          <div className="sdemo-group">
            <p className="sdemo-message">Found a spot for Sam’s party.</p>
            <figure className="sdemo-message sdemo-photo">
              <Spoiler
                media
                label="venue photo"
                revealed={revealed.photo}
                onRevealedChange={(next) => toggle("photo", next)}
                className="sdemo-media"
              >
                <img
                  src="/media/photos/venue.webp"
                  alt="A cobalt tile bar under amber pendant lights"
                />
              </Spoiler>
              <figcaption>Room for twenty.</figcaption>
            </figure>
          </div>

          <div className="sdemo-group">
            <p className="sdemo-message sdemo-outgoing">How do we get in?</p>
          </div>

          <div className="sdemo-group">
            <p className="sdemo-message">
              Side door code{" "}
              <Spoiler
                label="door code"
                revealed={revealed.code}
                onRevealedChange={(next) => toggle("code", next)}
              >
                4815
              </Spoiler>
              .
            </p>
          </div>

          <div className="sdemo-group">
            <p className="sdemo-message sdemo-outgoing">
              I got him{" "}
              <Spoiler
                label="gift"
                revealed={revealed.gift}
                onRevealedChange={(next) => toggle("gift", next)}
              >
                a black Leica M6
              </Spoiler>
              .
            </p>
          </div>

          <div className="sdemo-group">
            <p className="sdemo-message">
              See you{" "}
              <Spoiler
                label="time"
                revealed={revealed.time}
                onRevealedChange={(next) => toggle("time", next)}
              >
                Saturday at 8
              </Spoiler>
              !
            </p>
          </div>
        </div>

        <footer className="sdemo-foot">
          <p>
            <span>{count}</span> of 4 revealed
          </p>
          <button
            type="button"
            disabled={count === 0}
            onClick={() => setRevealed({})}
          >
            <EyeClosed size={16} strokeWidth={1.75} aria-hidden="true" />
            Hide all
          </button>
        </footer>
      </section>
    </SpoilerDust>
  );
}
