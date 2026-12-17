export const securityAccount = {
  product: "Fieldnote",
  email: "maya@fieldnote.example",
  setupKey: "QK7M R2XD 5LVA N3WE",
  demoCode: "246810",
  backupCodes: [
    "h4k7-2pmx",
    "9wqe-7r3d",
    "t2vn-8kfa",
    "m6xc-4jhb",
    "3rpz-q9vl",
    "ky8d-5tam",
    "a7fs-2xvq",
    "e5nh-6wc8",
  ],
  addedLabel: "Added today",
};

export interface SecuritySession {
  id: string;
  device: string;
  client: string;
  location: string;
  lastActive: string;
  icon: "laptop" | "phone" | "desktop" | "tablet";
  current?: boolean;
  newLocation?: boolean;
}

export const securitySessions: SecuritySession[] = [
  {
    id: "macbook",
    device: "MacBook Pro",
    client: "Chrome 129",
    location: "San Francisco, US",
    lastActive: "Active now",
    icon: "laptop",
    current: true,
  },
  {
    id: "iphone",
    device: "iPhone 15 Pro",
    client: "Fieldnote for iOS",
    location: "San Francisco, US",
    lastActive: "2 hours ago",
    icon: "phone",
  },
  {
    id: "windows",
    device: "Windows desktop",
    client: "Edge 128",
    location: "Austin, US",
    lastActive: "Yesterday at 4:12 PM",
    icon: "desktop",
  },
  {
    id: "ipad",
    device: "iPad Air",
    client: "Safari 18",
    location: "Lisbon, PT",
    lastActive: "Sep 14",
    icon: "tablet",
  },
  {
    id: "thinkpad",
    device: "ThinkPad X1",
    client: "Firefox 130",
    location: "Berlin, DE",
    lastActive: "Sep 9",
    icon: "laptop",
    newLocation: true,
  },
];
