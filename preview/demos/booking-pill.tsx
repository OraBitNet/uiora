/**
 * BookingPill demo (preview only, not part of registry files).
 */
import { BookingPill } from "../../registry/uiora/booking-pill/booking-pill";
import "./booking-pill.demo.css";

const startDate = "2026-09-21";

export function ReserveTable() {
  return (
    <div className="uiora-bp-demo-stage">
      <BookingPill
        venue="Olea"
        venueDetail="12 Harbour Street, Lisbon"
        startDate={startDate}
        days={21}
        hourCycle={12}
        locale="en-US"
        preferredTime="20:00"
        defaultPartySize={2}
        defaultSelectedIndex={1}
        maxPartySize={12}
        isAvailable={(date, time, party) => {
          const day = new Date(`${date}T12:00:00`).getDay();
          if (day === 1) return false;
          if (party > 6 && time >= "20:30") return false;
          return !["17:30", "20:00", "21:00"].includes(time) && !(time === "19:00" && day === 5);
        }}
        onConfirm={async (booking) => {
          await new Promise((resolve) => setTimeout(resolve, 700));
          void booking;
        }}
      />
    </div>
  );
}
