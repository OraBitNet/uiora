/**
 * Card 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { Check } from "lucide-react";
import { Button } from "../../registry/uiora/button/button";
import { Card } from "../../registry/uiora/card/card";

export function LobbyLoungeCard() {
  const [saved, setSaved] = React.useState(false);

  return (
    <div className="s-cards-canvas">
      <Card
        className="s-cards-demo"
        title="Lobby lounge"
        description="A deep armchair and ottoman against dark green walls, lit by one window."
        media={
          <img
            className="s-cards-photo"
            src="/media/photos/terracotta-waves.jpg"
            alt="Warm textured walls in a quiet lounge"
          />
        }
        avatar={<img src="/media/people/sofia-ramirez.svg" alt="" />}
        meta="Sofia Ramirez"
        status="Updated 2 hours ago"
        action={
          <Button
            size="sm"
            variant={saved ? "secondary" : "primary"}
            aria-pressed={saved}
            onClick={() => setSaved(!saved)}
          >
            {saved ? (
              <>
                <Check width={16} height={16} strokeWidth={1.75} />
                Saved
              </>
            ) : (
              "Save"
            )}
          </Button>
        }
        details={
          <div className="s-cards-details">
            <p>
              Book the lounge for a quiet hour between meetings. The ottoman holds a tray
              for two, and the window seat catches the afternoon light.
            </p>
            <dl className="s-cards-facts">
              <div>
                <dt>Floor</dt>
                <dd>Ground level</dd>
              </div>
              <div>
                <dt>Seats</dt>
                <dd>12</dd>
              </div>
              <div>
                <dt>Hours</dt>
                <dd>07:00 – 23:00</dd>
              </div>
            </dl>
          </div>
        }
      />
    </div>
  );
}
