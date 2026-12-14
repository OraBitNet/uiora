/**
 * BottomSheet 演示（预览专用，不进 registry files）。
 */
import { Check } from "lucide-react";
import { Button } from "../../registry/uiora/button/button";
import {
  BottomSheet,
  BottomSheetClose,
} from "../../registry/uiora/bottom-sheet/bottom-sheet";

export function TripDetails() {
  return (
    <div className="s-frame">
      <div className="s-frame-bar">
        <span className="s-frame-logo" />
        <span className="s-frame-nav">
          <span />
          <span />
          <span />
        </span>
        <span className="s-frame-avatar" />
      </div>
      <div className="s-frame-body">
        <div className="s-frame-head">
          <span className="s-frame-heading">
            <span className="s-frame-title" />
            <span className="s-frame-sub" />
          </span>
          <BottomSheet
            trigger={<Button variant="secondary">View trip details</Button>}
            title="Lisbon to Copenhagen"
            description="Fri 24 Oct · Flight TP 754"
            detents={[0.45, 0.92]}
          >
            <div className="s-sheet-body">
              <div className="s-sheet-times">
                <div className="s-sheet-leg">
                  <span className="s-sheet-time">07:45</span>
                  <span className="s-sheet-city">Lisbon, T1</span>
                </div>
                <span className="s-sheet-track">
                  <span className="s-sheet-duration">3h 35m</span>
                </span>
                <div className="s-sheet-leg" data-align="end">
                  <span className="s-sheet-time">12:20</span>
                  <span className="s-sheet-city">Copenhagen, T3</span>
                </div>
              </div>
              <p className="s-sheet-status">
                <Check size={14} aria-hidden="true" />
                On time. Boarding 07:05 at gate B32.
              </p>
              <div className="s-sheet-facts">
                <div className="s-sheet-fact">
                  <span>Seat</span>
                  <strong>14C</strong>
                </div>
                <div className="s-sheet-fact">
                  <span>Group</span>
                  <strong>3</strong>
                </div>
                <div className="s-sheet-fact">
                  <span>Bags</span>
                  <strong>1 × 23 kg</strong>
                </div>
              </div>
              <div className="s-sheet-actions">
                <BottomSheetClose asChild>
                  <Button>Check in</Button>
                </BottomSheetClose>
                <BottomSheetClose asChild>
                  <Button variant="secondary">Copy booking code</Button>
                </BottomSheetClose>
              </div>
              <section className="s-sheet-section">
                <h4 className="s-sheet-heading">Itinerary</h4>
                <ol className="s-sheet-timeline">
                  <li>
                    <span className="s-sheet-timeline-time">05:50</span>
                    <span className="s-sheet-timeline-body">
                      <strong>Leave Rua das Flores</strong>
                      <span className="s-sheet-copy">Taxi to the airport, about 25 min</span>
                    </span>
                  </li>
                  <li>
                    <span className="s-sheet-timeline-time">07:05</span>
                    <span className="s-sheet-timeline-body">
                      <strong>Boarding at gate B32</strong>
                      <span className="s-sheet-copy">Group 3 boards from 07:20</span>
                    </span>
                  </li>
                  <li>
                    <span className="s-sheet-timeline-time">07:45</span>
                    <span className="s-sheet-timeline-body">
                      <strong>Departs Lisbon</strong>
                      <span className="s-sheet-copy">Flight TP 754</span>
                    </span>
                  </li>
                  <li>
                    <span className="s-sheet-timeline-time">12:20</span>
                    <span className="s-sheet-timeline-body">
                      <strong>Lands in Copenhagen</strong>
                      <span className="s-sheet-copy">Terminal 3</span>
                    </span>
                  </li>
                  <li>
                    <span className="s-sheet-timeline-time">12:50</span>
                    <span className="s-sheet-timeline-body">
                      <strong>Bags at belt 4</strong>
                      <span className="s-sheet-copy">About 15 min after landing</span>
                    </span>
                  </li>
                </ol>
              </section>
            </div>
          </BottomSheet>
        </div>
        <div className="s-frame-blocks">
          <span />
          <span />
          <span />
          <span data-wide />
        </div>
      </div>
    </div>
  );
}
