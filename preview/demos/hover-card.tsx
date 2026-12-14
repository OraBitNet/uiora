/**
 * HoverCard 演示（预览专用，不进 registry files）。
 */
import { Clock } from "lucide-react";
import { HoverCard, HoverCardProfile } from "../../registry/uiora/hover-card/hover-card";

const hoverCardPerson = {
  name: "Jasmine Brooks",
  avatar: "/avatars/jasmine.svg",
  role: "Engineering manager, Billing",
  bio: "Leads the billing team of seven. Runs the Tuesday launch review.",
  stats: [
    { label: "Reports", value: 7 },
    { label: "Launches this year", value: 18 },
  ],
  meta: (
    <>
      <Clock size={12} aria-hidden="true" />
      2:58 am in Toronto
    </>
  ),
};

export function TeammateCard() {
  return (
    <div className="s-overlay-demo">
      <HoverCard content={<HoverCardProfile {...hoverCardPerson} />}>
        <button type="button" className="s-mention">
          <img className="s-avatar" src="/avatars/jasmine.svg" alt="" />
          Jasmine Brooks
        </button>
      </HoverCard>
    </div>
  );
}
