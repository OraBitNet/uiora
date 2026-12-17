export type ChannelId = "email" | "push" | "slack" | "inApp";

export type ChannelIcon = "mail" | "smartphone" | "slack" | "inbox";

export interface Channel {
  id: ChannelId;
  label: string;
  shortLabel: string;
  icon: ChannelIcon;
}

export interface EmailPreview {
  subject: string;
  preheader: string;
}

export interface PushPreview {
  title: string;
  body: string;
}

export interface SlackPreview {
  lead: string;
  detail: string;
}

export interface InAppPreview {
  text: string;
  context: string;
}

export interface EventPreview {
  email: EmailPreview;
  push: PushPreview;
  slack: SlackPreview;
  inApp: InAppPreview;
}

export interface NotificationEvent {
  id: string;
  label: string;
  preview: EventPreview;
  actor?: { name: string };
  locked?: Partial<Record<ChannelId, string>>;
  unmutable?: string;
}

export interface EventCategory {
  id: string;
  label: string;
  events: NotificationEvent[];
}

export interface Project {
  id: string;
  name: string;
  lead: string;
}

export type Routing = Record<string, Record<ChannelId, boolean>>;
export type ChannelOverrides = Partial<Record<ChannelId, boolean>>;
export type Overrides = Record<string, Record<string, ChannelOverrides>>;

export const notificationChannels: Channel[] = [
  { id: "email", label: "Email", shortLabel: "Email", icon: "mail" },
  { id: "push", label: "Push", shortLabel: "Push", icon: "smartphone" },
  { id: "slack", label: "Slack", shortLabel: "Slack", icon: "slack" },
  { id: "inApp", label: "In-app", shortLabel: "In-app", icon: "inbox" },
];

export const notificationCategories: EventCategory[] = [
  {
    id: "conversations",
    label: "Conversations",
    events: [
      {
        id: "mention",
        label: "Someone mentions you",
        actor: { name: "Jasmine Brooks" },
        preview: {
          email: {
            subject: "Jasmine Brooks mentioned you in Checkout copy review",
            preheader: "@Emma can you take a pass on the empty cart state before Thursday?",
          },
          push: {
            title: "Jasmine Brooks mentioned you",
            body: "@Emma can you take a pass on the empty cart state before Thursday?",
          },
          slack: {
            lead: "Jasmine Brooks mentioned you in Checkout copy review",
            detail: "@Emma can you take a pass on the empty cart state before Thursday?",
          },
          inApp: {
            text: "Jasmine Brooks mentioned you in Checkout copy review",
            context: "Atlas web app",
          },
        },
      },
      {
        id: "reply",
        label: "Replies to your comments",
        actor: { name: "Marcus Chen" },
        preview: {
          email: {
            subject: "Marcus Chen replied to your comment",
            preheader: "Good catch. I moved the empty state into the cart component and left a note for QA.",
          },
          push: {
            title: "Marcus Chen replied",
            body: "Good catch. I moved the empty state into the cart component and left a note for QA.",
          },
          slack: {
            lead: "Marcus Chen replied to your comment in Cart flow",
            detail: "Good catch. I moved the empty state into the cart component and left a note for QA.",
          },
          inApp: {
            text: "Marcus Chen replied to your comment in Cart flow",
            context: "Atlas web app",
          },
        },
      },
      {
        id: "dm",
        label: "Direct messages",
        actor: { name: "Priya Nair" },
        preview: {
          email: {
            subject: "Priya Nair sent you a message",
            preheader: "Do you have five minutes to look at the new pricing page before stand-up?",
          },
          push: {
            title: "Priya Nair",
            body: "Do you have five minutes to look at the new pricing page before stand-up?",
          },
          slack: {
            lead: "Priya Nair sent you a direct message",
            detail: "Do you have five minutes to look at the new pricing page before stand-up?",
          },
          inApp: {
            text: "Priya Nair sent you a direct message",
            context: "Northwind inbox",
          },
        },
      },
    ],
  },
  {
    id: "tasks",
    label: "Tasks",
    events: [
      {
        id: "assigned",
        label: "Assigned to you",
        actor: { name: "Diego Alvarez" },
        preview: {
          email: {
            subject: "Diego Alvarez assigned you a task",
            preheader: "Polish the mobile navigation states · Due Friday, Sep 26",
          },
          push: {
            title: "New task assigned",
            body: "Polish the mobile navigation states · Due Friday",
          },
          slack: {
            lead: "Diego Alvarez assigned you a task",
            detail: "Polish the mobile navigation states · Due Friday, Sep 26",
          },
          inApp: {
            text: "Diego Alvarez assigned you a task",
            context: "Mobile app · Product",
          },
        },
      },
      {
        id: "due",
        label: "Due tomorrow",
        preview: {
          email: {
            subject: "Three tasks are due tomorrow",
            preheader: "Review empty states, Ship cart analytics, and Update the checkout prototype.",
          },
          push: {
            title: "Three tasks due tomorrow",
            body: "Review empty states · Ship cart analytics · Update the checkout prototype",
          },
          slack: {
            lead: "Three tasks are due tomorrow",
            detail: "Review empty states · Ship cart analytics · Update the checkout prototype",
          },
          inApp: {
            text: "Three tasks are due tomorrow",
            context: "My tasks",
          },
        },
      },
      {
        id: "status",
        label: "Status changes you follow",
        unmutable: "Only the in-app record stays on when this is muted.",
        preview: {
          email: {
            subject: "Cart flow moved to In review",
            preheader: "Marcus Chen moved Cart flow from In progress to In review.",
          },
          push: {
            title: "Cart flow moved to In review",
            body: "Marcus Chen moved Cart flow from In progress to In review.",
          },
          slack: {
            lead: "Cart flow moved to In review",
            detail: "Marcus Chen moved Cart flow from In progress to In review.",
          },
          inApp: {
            text: "Cart flow moved to In review",
            context: "Atlas web app · Projects",
          },
        },
      },
    ],
  },
  {
    id: "releases",
    label: "Releases",
    events: [
      {
        id: "deployFailed",
        label: "Deploy failed",
        preview: {
          email: {
            subject: "Deploy failed on production",
            preheader: "The web build stopped at the asset step. The previous release is still serving traffic.",
          },
          push: {
            title: "Deploy failed",
            body: "The web build stopped at the asset step. The previous release is still serving traffic.",
          },
          slack: {
            lead: "Deploy failed on production",
            detail: "The web build stopped at the asset step. The previous release is still serving traffic.",
          },
          inApp: {
            text: "Deploy failed on production",
            context: "Atlas web app · Releases",
          },
        },
      },
      {
        id: "shipped",
        label: "Release shipped",
        preview: {
          email: {
            subject: "Release 2.14 is live",
            preheader: "Checkout copy review, faster cart loading, and 12 fixes are now in production.",
          },
          push: {
            title: "Release 2.14 is live",
            body: "Checkout copy review, faster cart loading, and 12 fixes are now in production.",
          },
          slack: {
            lead: "Release 2.14 shipped to production",
            detail: "Checkout copy review, faster cart loading, and 12 fixes are now live.",
          },
          inApp: {
            text: "Release 2.14 is live",
            context: "Atlas web app · Releases",
          },
        },
      },
    ],
  },
  {
    id: "account",
    label: "Account",
    events: [
      {
        id: "signin",
        label: "New sign-in",
        locked: { email: "Always emailed for your security" },
        unmutable: "Security alerts can't be muted",
        preview: {
          email: {
            subject: "New sign-in from Chrome on macOS",
            preheader: "We noticed a new sign-in to your Northwind account from Lisbon, Portugal.",
          },
          push: {
            title: "New sign-in to Northwind",
            body: "Chrome on macOS · Lisbon, Portugal · Just now",
          },
          slack: {
            lead: "New sign-in to your Northwind account",
            detail: "Chrome on macOS · Lisbon, Portugal · Just now",
          },
          inApp: {
            text: "New sign-in from Chrome on macOS",
            context: "Account security",
          },
        },
      },
      {
        id: "invoice",
        label: "Invoice ready",
        preview: {
          email: {
            subject: "Your September invoice is ready",
            preheader: "Invoice #NW-2048 for $199.00 is available in your billing settings.",
          },
          push: {
            title: "September invoice ready",
            body: "Invoice #NW-2048 for $199.00 is available in billing.",
          },
          slack: {
            lead: "September invoice is ready",
            detail: "Invoice #NW-2048 for $199.00 is available in your billing settings.",
          },
          inApp: {
            text: "Your September invoice is ready",
            context: "Billing · Northwind",
          },
        },
      },
    ],
  },
];

export const notificationRouting: Routing = {
  mention: { email: true, push: true, slack: true, inApp: true },
  reply: { email: false, push: true, slack: false, inApp: true },
  dm: { email: false, push: true, slack: true, inApp: true },
  assigned: { email: true, push: true, slack: false, inApp: true },
  due: { email: true, push: true, slack: false, inApp: true },
  status: { email: false, push: false, slack: false, inApp: true },
  deployFailed: { email: true, push: true, slack: true, inApp: true },
  shipped: { email: false, push: false, slack: true, inApp: true },
  signin: { email: true, push: true, slack: false, inApp: false },
  invoice: { email: true, push: false, slack: false, inApp: false },
};

export const notificationMuted: string[] = ["status"];

export const notificationProjects: Project[] = [
  { id: "brand-refresh", name: "Brand refresh", lead: "Jasmine Brooks" },
  { id: "atlas-web", name: "Atlas web app", lead: "Marcus Chen" },
  { id: "mobile", name: "Mobile app", lead: "Priya Nair" },
];

export const notificationOverrides: Overrides = {
  "brand-refresh": {
    mention: { email: false, inApp: false },
    deployFailed: { push: false },
  },
  "atlas-web": {},
  mobile: {},
};

export const notificationRecipient = {
  name: "Emma Collins",
  email: "emma@northwind.studio",
  workspace: "Northwind",
};

export const notificationDefaultEvent = "mention";

export function allNotificationEvents(categories: EventCategory[]) {
  return categories.flatMap((category) => category.events);
}
