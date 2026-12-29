import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { ReferralCard, type Referral } from "../../registry/uiora/referral-card/referral-card";
import { Button } from "../../registry/uiora/button/button";
import "./referral-card.demo.css";

const friends: Referral[] = [
  {
    id: "ryan",
    name: "Ryan Sullivan",
    email: "ryan@ledgerly.com",
    stage: "invited",
    invitedAt: "2026-10-26",
    avatar: "/media/people/daniel-kim.webp",
  },
  {
    id: "chloe",
    name: "Chloe Nguyen",
    email: "chloe@parcel.so",
    stage: "signed-up",
    invitedAt: "2026-10-23",
    avatar: "/media/people/chloe-nguyen.webp",
  },
  {
    id: "priya",
    name: "Priya Shah",
    email: "priya@hexwork.io",
    stage: "invited",
    invitedAt: "2026-10-21",
    avatar: "/media/people/olivia-bennett.webp",
  },
  {
    id: "daniel",
    name: "Daniel Kim",
    email: "daniel@fieldnote.studio",
    stage: "earned",
    invitedAt: "2026-10-17",
    avatar: "/media/people/daniel-kim.webp",
  },
  {
    id: "jasmine",
    name: "Jasmine Brooks",
    email: "jasmine@lumen.dev",
    stage: "earned",
    invitedAt: "2026-10-12",
    avatar: "/media/people/jasmine-brooks.webp",
  },
  {
    id: "marcus",
    name: "Marcus Johnson",
    email: "marcus@tidewater.co",
    stage: "earned",
    invitedAt: "2026-10-06",
    avatar: "/media/people/marcus-johnson.webp",
  },
];

export function InviteFriends() {
  const [run, setRun] = useState(0);
  return (
    <div className="friends-demo">
      <ReferralCard key={run} referrals={friends} simulate />
      <Button variant="ghost" size="sm" onClick={() => setRun((n) => n + 1)}>
        <RotateCcw size={14} />
        Replay
      </Button>
    </div>
  );
}
