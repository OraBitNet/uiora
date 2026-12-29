import {
  SocialProofToast,
  sampleSocialProofEvents,
} from "../../registry/uiora/social-proof-toast/social-proof-toast";
import "./social-proof-toast.demo.css";

const events = sampleSocialProofEvents.map((event) => {
  const avatars: Record<string, string> = {
    sofia: "sofia-ramirez",
    daniel: "daniel-kim",
    jasmine: "jasmine-brooks",
  };
  const photo = avatars[event.id];
  return photo
    ? { ...event, avatar: `/media/people/${photo}.webp` }
    : {
        ...event,
        logo: (
          <span>
            <img alt="" src={`/media/integrations/${event.id}.svg`} />
          </span>
        ),
      };
});

export function RecentActivity() {
  return (
    <div className="recent-activity-demo">
      <SocialProofToast events={events} prefill={2} interval={3200} />
    </div>
  );
}
