"use client";

import { OrbitLogos } from "../../registry/uiora/orbit-logos/orbit-logos";
import "./orbit-logos.demo.css";

const mark = (name: string) => (
  <img src={`/media/integrations/${name}.svg`} alt="" draggable={false} />
);

const integrations = [
  {
    id: "stripe",
    name: "Stripe",
    icon: "M19 2v5.7c-2.1-1.1-4.5-1.8-6.6-1.8-1.6 0-2.4.4-2.4 1.3 0 2.7 9.8 1.7 9.8 9 0 4.9-3.8 7.4-9 7.4-2.9 0-5.5-.6-7.5-1.5v-6c2.5 1.4 5.3 2.2 7.5 2.2 1.6 0 2.4-.4 2.4-1.5 0-2.7-9.8-1.6-9.8-9 0-4.6 3.6-7.3 8.6-7.3 2.6 0 5.1.5 7 1.5Z",
    color: "var(--tone-violet)",
    category: "Payments",
    description: "Starts trials, meters usage, and bills customers in one place.",
    href: "https://stripe.com/docs",
  },
  {
    id: "github",
    name: "GitHub",
    icon: mark("github"),
    category: "Dev",
    description: "Links pull requests, checks, and releases to your workspace.",
    connected: true,
    href: "https://docs.github.com",
  },
  {
    id: "slack",
    name: "Slack",
    icon: mark("slack"),
    category: "Comms",
    description: "Posts reviews, incidents, and launch updates to any channel.",
    connected: true,
    href: "https://api.slack.com",
  },
  {
    id: "figma",
    name: "Figma",
    icon: mark("figma"),
    category: "Design",
    description: "Embeds live frames and keeps product work beside the plan.",
    connected: true,
    href: "https://www.figma.com/developers",
  },
  {
    id: "google-drive",
    name: "Google Drive",
    icon: mark("google-drive"),
    category: "Storage",
    description: "Indexes project briefs, exports, and shared team folders.",
    href: "https://developers.google.com/drive",
  },
  {
    id: "linear",
    name: "Linear",
    icon: mark("linear"),
    category: "Dev",
    description: "Turns customer feedback into issues with the right project.",
    href: "https://developers.linear.app",
  },
  {
    id: "shopify",
    name: "Shopify",
    icon: mark("shopify"),
    category: "Payments",
    description: "Keeps orders, customer records, and inventory events together.",
    href: "https://shopify.dev/docs",
  },
  {
    id: "discord",
    name: "Discord",
    icon: mark("discord"),
    category: "Comms",
    description: "Brings community updates and support threads into one queue.",
    href: "https://discord.com/developers/docs",
  },
  {
    id: "vercel",
    name: "Vercel",
    icon: mark("vercel"),
    category: "Dev",
    description: "Adds preview links and deployment status to every release.",
    connected: true,
    href: "https://vercel.com/docs",
  },
  {
    id: "dropbox",
    name: "Dropbox",
    icon: mark("dropbox"),
    category: "Storage",
    description: "Connects final assets and customer uploads without copy steps.",
    href: "https://www.dropbox.com/developers",
  },
  {
    id: "framer",
    name: "Framer",
    icon: mark("framer"),
    category: "Design",
    description: "Publishes approved prototypes directly from the design file.",
    href: "https://www.framer.com/developers",
  },
  {
    id: "cloudflare",
    name: "Cloudflare",
    icon: mark("cloudflare"),
    category: "Dev",
    description: "Surfaces edge health and domain changes where teams work.",
    href: "https://developers.cloudflare.com",
  },
  {
    id: "loom",
    name: "Loom",
    icon: mark("loom"),
    category: "Design",
    description: "Turns quick walkthroughs into reviewable product notes.",
    href: "https://developers.loom.com",
  },
  {
    id: "supabase",
    name: "Supabase",
    icon: mark("supabase"),
    category: "Storage",
    description: "Keeps records, authentication events, and files in sync.",
    href: "https://supabase.com/docs",
  },
];

export function IntegrationsOrbit() {
  return (
    <div className="ol-demo">
      <OrbitLogos
        logos={integrations}
        label="Integrations"
        onConnect={() => new Promise((resolve) => window.setTimeout(resolve, 760))}
      />
    </div>
  );
}
