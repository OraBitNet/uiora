import { useState } from "react";
import { Check, FileText, RotateCcw, TriangleAlert } from "lucide-react";
import {
  StretchRefresh,
  type StretchRefreshProps,
} from "../../registry/uiora/stretch-refresh/stretch-refresh";
import "./stretch-refresh.demo.css";

type ActivityIcon = "check" | "invoice" | "warning";

interface Activity {
  id: string;
  actor:
    | { name: string; avatar: string }
    | { name: string; icon: ActivityIcon; tone: "success" | "danger" | "neutral" };
  action: string;
  target: string;
  quote?: string;
  attachment?: { src: string; alt: string };
  meta: string;
}

const seed: Activity[] = [
  {
    id: "a1",
    actor: { name: "Sarah Mitchell", avatar: "/preview/media/people/jordan-reyes.svg" },
    action: "merged",
    target: "Retry failed card payments",
    meta: "Checkout · 14 min ago",
  },
  {
    id: "a2",
    actor: { name: "Build 2481", icon: "check", tone: "success" },
    action: "passed on",
    target: "staging",
    meta: "Deploys · 22 min ago",
  },
  {
    id: "a3",
    actor: { name: "Marcus Reed", avatar: "/preview/media/people/tyler-hayes.svg" },
    action: "commented on",
    target: "Q4 roadmap",
    quote: "Can search move to week 3? Filters depend on it.",
    meta: "Planning · 38 min ago",
  },
  {
    id: "a4",
    actor: { name: "Halden Supply", icon: "invoice", tone: "neutral" },
    action: "paid invoice",
    target: "INV-2043",
    meta: "$4,820.00 · 1 hr ago",
  },
  {
    id: "a5",
    actor: { name: "Jenny Tran", avatar: "/preview/media/people/emma-collins.svg" },
    action: "added a photo to",
    target: "Autumn collection",
    attachment: {
      src: "/preview/media/photos/throw.webp",
      alt: "A sunlit ochre throw blanket",
    },
    meta: "Brand · 2 hr ago",
  },
  {
    id: "a6",
    actor: { name: "Ethan Walsh", avatar: "/preview/media/people/marcus-johnson.svg" },
    action: "closed",
    target: "Safari date picker jumps",
    meta: "Web app · 3 hr ago",
  },
  {
    id: "a7",
    actor: { name: "Ryan Torres", avatar: "/preview/media/people/jasmine-brooks.svg" },
    action: "published",
    target: "September release notes",
    meta: "Docs · Yesterday",
  },
];

const arrivals: Activity[][] = [
  [
    {
      id: "b1",
      actor: { name: "Ethan Walsh", avatar: "/preview/media/people/marcus-johnson.svg" },
      action: "replied on",
      target: "Retry failed card payments",
      quote: "Shipping it after lunch.",
      meta: "Checkout · Just now",
    },
    {
      id: "b2",
      actor: { name: "Build 2482", icon: "warning", tone: "danger" },
      action: "failed on",
      target: "main",
      meta: "2 checkout tests · Just now",
    },
    {
      id: "b3",
      actor: { name: "Ryan Torres", avatar: "/preview/media/people/jasmine-brooks.svg" },
      action: "requested your review on",
      target: "Search filters",
      meta: "Web app · Just now",
    },
  ],
  [
    {
      id: "c1",
      actor: { name: "Jenny Tran", avatar: "/preview/media/people/emma-collins.svg" },
      action: "added a photo to",
      target: "Big Sur offsite",
      attachment: {
        src: "/preview/media/photos/house-red.webp",
        alt: "A carafe of red wine on a linen table",
      },
      meta: "Events · Just now",
    },
  ],
  [
    {
      id: "d1",
      actor: { name: "Northwind Co.", icon: "invoice", tone: "neutral" },
      action: "paid invoice",
      target: "INV-2051",
      meta: "$1,260.00 · Just now",
    },
    {
      id: "d2",
      actor: { name: "Marcus Reed", avatar: "/preview/media/people/tyler-hayes.svg" },
      action: "assigned you",
      target: "Empty state copy",
      meta: "Planning · Just now",
    },
  ],
];

function ActivityGlyph({ icon }: { icon: ActivityIcon }) {
  if (icon === "check") return <Check size={20} strokeWidth={1.7} aria-hidden="true" />;
  if (icon === "warning") {
    return <TriangleAlert size={19} strokeWidth={1.7} aria-hidden="true" />;
  }
  return <FileText size={19} strokeWidth={1.6} aria-hidden="true" />;
}

function ActivityRow({ item, unread }: { item: Activity; unread: boolean }) {
  const avatar = "avatar" in item.actor;
  return (
    <div className="sdemo-entry">
      <span
        className="sdemo-avatar"
        data-kind={avatar ? "photo" : "icon"}
        data-tone={"tone" in item.actor ? item.actor.tone : undefined}
        aria-hidden="true"
      >
        {avatar ? (
          <img
            src={item.actor.avatar}
            alt=""
            width={32}
            height={32}
            draggable={false}
          />
        ) : (
          <ActivityGlyph icon={item.actor.icon} />
        )}
      </span>
      <div className="sdemo-body">
        <p className="sdemo-line">
          {unread ? <span className="sdemo-srOnly">New. </span> : null}
          <span className="sdemo-name">{item.actor.name}</span> {item.action}{" "}
          <span className="sdemo-name">{item.target}</span>
        </p>
        {item.quote ? <p className="sdemo-quote">“{item.quote}”</p> : null}
        {item.attachment ? (
          <span className="sdemo-attachment">
            <img
              src={item.attachment.src}
              alt={item.attachment.alt}
              draggable={false}
            />
          </span>
        ) : null}
        <p className="sdemo-meta">{item.meta}</p>
      </div>
      <span className="sdemo-dot" data-on={unread || undefined} aria-hidden="true" />
    </div>
  );
}

export function StretchRefreshDemo() {
  const [items, setItems] = useState(seed);
  const [cycle, setCycle] = useState(0);
  const [unread, setUnread] = useState<ReadonlySet<string>>(() => new Set());

  const refresh: StretchRefreshProps<Activity>["onRefresh"] = async () => {
    await new Promise((resolve) => window.setTimeout(resolve, 650));
    const next = arrivals[cycle] ?? [];
    setCycle((value) => value + 1);
    setUnread(new Set(next.map((item) => item.id)));
    if (next.length === 0) return "You’re up to date";
    setItems((current) => [...next, ...current]);
    return `${next.length} new ${next.length === 1 ? "update" : "updates"}`;
  };

  function reset() {
    setItems(seed);
    setCycle(0);
    setUnread(new Set());
  }

  return (
    <div className="sdemo-root">
      <div className="sdemo-demo">
        <StretchRefresh
          className="sdemo-feed"
          title="Brightline activity"
          subtitle={cycle > 0 ? "Updated just now" : "Updated 14 min ago"}
          items={items}
          getKey={(item) => item.id}
          renderItem={(item) => (
            <ActivityRow item={item} unread={unread.has(item.id)} />
          )}
          onRefresh={refresh}
          refreshLabel="Refresh activity"
        />
        <div className="sdemo-footer">
          <button
            type="button"
            className="sdemo-reset"
            onClick={reset}
            disabled={cycle === 0}
          >
            <RotateCcw size={14} strokeWidth={1.8} aria-hidden="true" />
            Reset
          </button>
        </div>
      </div>
    </div>
  );
}
