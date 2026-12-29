import { SlideToConfirm } from "../../registry/uiora/slide-to-confirm/slide-to-confirm";
import "./slide-to-confirm.demo.css";

export function SendTickets() {
  return (
    <div className="ticket-transfer">
      <header>
        <img src="/media/people/marcus-johnson.webp" alt="" />
        <span>
          Emily Parker<small>Concert tickets</small>
        </span>
        <strong>$240.00</strong>
      </header>
      <SlideToConfirm
        label="Slide to send $240"
        pendingLabel="Sending"
        confirmedLabel="Sent to Emily"
        errorLabel="Not sent, slide to retry"
        resetAfter={2600}
        onConfirm={() => new Promise((resolve) => setTimeout(resolve, 1100))}
      />
      <p>Simulated transfer</p>
    </div>
  );
}
