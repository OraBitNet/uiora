export type CrmPage = "contacts" | "companies" | "company-record" | "deals" | "inbox";
export type CrmStatus = "Lead" | "Active" | "At risk" | "Churned";
export type CrmDealStage = "Qualified" | "Proposal" | "Negotiation" | "Won";

export interface CrmActivity { id: string; title: string; detail: string; at: string; tone?: "accent" | "success" | "muted"; }
export interface CrmContact { id: string; name: string; initials: string; email: string; company: string; location: string; owner: string; status: CrmStatus; lastContact: string; starred?: boolean; activities: CrmActivity[]; }
export interface CrmCompany { id: string; name: string; initials: string; industry: string; employees: number; owner: string; stage: "Prospect" | "Customer" | "Expansion"; revenue: string; contactIds: string[]; }
export interface CrmDeal { id: string; name: string; company: string; owner: string; amount: number; stage: CrmDealStage; closeDate: string; }
export interface CrmInboxThread { id: string; name: string; company: string; subject: string; preview: string; channel: "Email" | "Chat"; status: "Open" | "Waiting" | "Snoozed"; updated: string; messages: { id: string; author: "them" | "you"; body: string; at: string }[]; }

export const crmOwners = ["Maya Chen", "Jon Bell", "Nora Shah", "Alex Kim"];
export const crmContacts: CrmContact[] = [
  { id: "ct-1", name: "Maya Chen", initials: "MC", email: "maya@northstar.io", company: "Northstar Labs", location: "San Francisco, CA", owner: "Maya Chen", status: "Active", lastContact: "Today", starred: true, activities: [{ id: "a1", title: "Meeting completed", detail: "Product roadmap review", at: "Today, 10:42 AM", tone: "success" }, { id: "a2", title: "Deal updated", detail: "Enterprise expansion · $48,000", at: "Yesterday", tone: "accent" }] },
  { id: "ct-2", name: "Elliot Park", initials: "EP", email: "elliot@loomworks.co", company: "Loomworks", location: "New York, NY", owner: "Jon Bell", status: "Lead", lastContact: "Yesterday", activities: [{ id: "a3", title: "Email sent", detail: "Follow-up on the proposal", at: "Yesterday, 4:18 PM", tone: "accent" }] },
  { id: "ct-3", name: "Priya Nair", initials: "PN", email: "priya@fieldnote.com", company: "Fieldnote", location: "Austin, TX", owner: "Nora Shah", status: "Active", lastContact: "Mar 18", starred: true, activities: [{ id: "a4", title: "Note added", detail: "Needs security review before renewal", at: "Mar 18", tone: "muted" }] },
  { id: "ct-4", name: "Theo Martin", initials: "TM", email: "theo@harbor.fm", company: "Harbor FM", location: "London, UK", owner: "Alex Kim", status: "At risk", lastContact: "Mar 15", activities: [{ id: "a5", title: "Call logged", detail: "Discussed adoption blockers", at: "Mar 15", tone: "accent" }] },
  { id: "ct-5", name: "Sofia Alvarez", initials: "SA", email: "sofia@orbitpay.com", company: "Orbit Pay", location: "Miami, FL", owner: "Maya Chen", status: "Active", lastContact: "Mar 12", activities: [{ id: "a6", title: "Contact created", detail: "Imported from website form", at: "Mar 12", tone: "success" }] },
  { id: "ct-6", name: "David Okafor", initials: "DO", email: "david@cinder.ai", company: "Cinder AI", location: "Toronto, CA", owner: "Jon Bell", status: "Churned", lastContact: "Mar 08", activities: [{ id: "a7", title: "Status changed", detail: "Moved to Churned", at: "Mar 08", tone: "muted" }] },
  { id: "ct-7", name: "Lena Hoffmann", initials: "LH", email: "lena@kinetic.design", company: "Kinetic Design", location: "Berlin, DE", owner: "Nora Shah", status: "Lead", lastContact: "Mar 06", activities: [{ id: "a8", title: "Email opened", detail: "Pricing overview", at: "Mar 06", tone: "accent" }] },
  { id: "ct-8", name: "Owen Brooks", initials: "OB", email: "owen@clearpath.dev", company: "Clearpath", location: "Chicago, IL", owner: "Alex Kim", status: "Active", lastContact: "Mar 02", activities: [{ id: "a9", title: "Deal updated", detail: "Added 12 seats", at: "Mar 02", tone: "success" }] },
];
export const crmCompanies: CrmCompany[] = [
  { id: "co-1", name: "Northstar Labs", initials: "NL", industry: "Technology", employees: 240, owner: "Maya Chen", stage: "Customer", revenue: "$92,400", contactIds: ["ct-1"] },
  { id: "co-2", name: "Loomworks", initials: "LW", industry: "Design", employees: 86, owner: "Jon Bell", stage: "Prospect", revenue: "$18,000", contactIds: ["ct-2"] },
  { id: "co-3", name: "Fieldnote", initials: "FN", industry: "Education", employees: 420, owner: "Nora Shah", stage: "Expansion", revenue: "$64,800", contactIds: ["ct-3"] },
  { id: "co-4", name: "Harbor FM", initials: "HF", industry: "Media", employees: 52, owner: "Alex Kim", stage: "Customer", revenue: "$31,200", contactIds: ["ct-4"] },
  { id: "co-5", name: "Orbit Pay", initials: "OP", industry: "Finance", employees: 180, owner: "Maya Chen", stage: "Customer", revenue: "$76,800", contactIds: ["ct-5"] },
];
export const crmDeals: CrmDeal[] = [
  { id: "dl-1", name: "Northstar expansion", company: "Northstar Labs", owner: "Maya Chen", amount: 48000, stage: "Negotiation", closeDate: "Apr 08" },
  { id: "dl-2", name: "Loomworks annual", company: "Loomworks", owner: "Jon Bell", amount: 18000, stage: "Proposal", closeDate: "Apr 16" },
  { id: "dl-3", name: "Fieldnote rollout", company: "Fieldnote", owner: "Nora Shah", amount: 64800, stage: "Qualified", closeDate: "May 02" },
  { id: "dl-4", name: "Orbit Pay seats", company: "Orbit Pay", owner: "Maya Chen", amount: 25200, stage: "Won", closeDate: "Mar 28" },
  { id: "dl-5", name: "Harbor renewal", company: "Harbor FM", owner: "Alex Kim", amount: 31200, stage: "Proposal", closeDate: "Apr 22" },
  { id: "dl-6", name: "Clearpath new logo", company: "Clearpath", owner: "Alex Kim", amount: 12000, stage: "Qualified", closeDate: "May 18" },
];
export const crmThreads: CrmInboxThread[] = [
  { id: "th-1", name: "Elliot Park", company: "Loomworks", subject: "A few questions about the proposal", preview: "Could you share the security overview?", channel: "Email", status: "Waiting", updated: "8m", messages: [{ id: "m1", author: "them", body: "Could you share the security overview and a sample rollout plan?", at: "9:12 AM" }, { id: "m2", author: "you", body: "Absolutely. I will send both over with the updated proposal.", at: "9:24 AM" }] },
  { id: "th-2", name: "Priya Nair", company: "Fieldnote", subject: "Renewal planning", preview: "The team is ready to review dates.", channel: "Chat", status: "Open", updated: "32m", messages: [{ id: "m3", author: "them", body: "The team is ready to review dates for the renewal.", at: "8:48 AM" }] },
  { id: "th-3", name: "Sofia Alvarez", company: "Orbit Pay", subject: "New seats for Q2", preview: "We would like to add twelve seats.", channel: "Email", status: "Open", updated: "2h", messages: [{ id: "m4", author: "them", body: "We would like to add twelve seats for Q2.", at: "Yesterday" }] },
  { id: "th-4", name: "Theo Martin", company: "Harbor FM", subject: "Adoption review", preview: "Can we move our review to Thursday?", channel: "Chat", status: "Snoozed", updated: "Yesterday", messages: [{ id: "m5", author: "them", body: "Can we move our review to Thursday?", at: "Yesterday" }] },
];
