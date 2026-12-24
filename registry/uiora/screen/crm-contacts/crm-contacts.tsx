"use client";

import { CrmProvider } from "./crm-context";
import { CrmShell } from "./crm-shell";

export type CrmBrand =
  | "stripe"
  | "spotify"
  | "github"
  | "netflix"
  | "coinbase"
  | "nvidia"
  | "substack";

export type CrmTag = "Customer" | "Lead" | "Partner" | "At risk";

export type CrmPage = "people" | "companies" | "deals" | "tasks";

export type CrmView = "all" | "mine" | "starred" | "cold";

export type CrmSortKey =
  | "person"
  | "company"
  | "status"
  | "openPipeline"
  | "lastTouch";

export type CrmColumnKey =
  | "company"
  | "status"
  | "owner"
  | "openPipeline"
  | "lastTouch"
  | "email"
  | "source"
  | "phone"
  | "location";

export interface CrmDeal {
  id: string;
  name: string;
  amount: number;
  /** Index into the ordered stages array. The last stage counts as won. */
  stage: number;
  closeDate?: string;
}

export interface CrmActivity {
  id: string;
  kind: string;
  title: string;
  body?: string;
  at: string;
  author?: string;
  /** ISO day used to group the timeline. */
  date?: string;
  via?: string;
}

export interface CrmContact {
  id: string;
  name: string;
  role: string;
  company: string;
  avatar?: string;
  email: string;
  phone: string;
  location: string;
  owner: string;
  tag: CrmTag;
  lastContact: string;
  lastContactAt?: string;
  starred?: boolean;
  brand?: CrmBrand;
  domain?: string;
  source?: string;
  deals: CrmDeal[];
  activity: CrmActivity[];
}

export interface CrmTask {
  id: string;
  title: string;
  contactId: string;
  due: string;
  done?: boolean;
}

export interface CrmOwner {
  name: string;
  avatar?: string;
  email?: string;
}

export interface CrmContactsProps {
  /** Controlled contacts. Pair with onContactsChange. */
  contacts?: CrmContact[];
  /** Initial contacts when uncontrolled. */
  defaultContacts?: CrmContact[];
  /** Called with the full list after any contact change. */
  onContactsChange?: (contacts: CrmContact[]) => void;
  /** Deal stages in order. The last stage counts as won. */
  stages?: string[];
  /** Controlled id of the person shown in the record panel. */
  selectedId?: string;
  /** Initial selection when uncontrolled. Defaults to the first contact. */
  defaultSelectedId?: string;
  /** Called when the selected record changes. */
  onSelectedChange?: (id: string) => void;
  /** Signed in user, used for notes, calls and the My contacts view. */
  currentUser?: string;
  /** Second line of the account row. */
  currentUserEmail?: string;
  /** Owners used by filters, menus and record fields. */
  owners?: CrmOwner[];
  /** Initial tasks for the Tasks page and sidebar follow ups. */
  defaultTasks?: CrmTask[];
  /** Called when a task is added or checked off. */
  onTasksChange?: (tasks: CrmTask[]) => void;
  /** ISO day used to measure relative dates, Going cold and overdue tasks. */
  today?: string;
  /** Workspace name in the sidebar and breadcrumbs. */
  workspace?: string;
  /** Workspaces shown in the workspace switcher. */
  workspaceOptions?: string[];
  /** Called after the active workspace changes. */
  onWorkspaceChange?: (workspace: string) => void;
  /** Users shown in the account switcher. Defaults to owners. */
  userOptions?: CrmOwner[];
  /** Called after the active user changes. */
  onCurrentUserChange?: (user: CrmOwner) => void;
  /** Closed-won target shown on the Deals page. */
  monthlyTarget?: number;
  /** Saved view the people table opens on. */
  defaultView?: CrmView;
  /** Page the screen opens on. */
  defaultPage?: CrmPage;
  /** ISO currency for deal amounts and totals. */
  currency?: string;
  /** Locale used for number and date formatting. */
  locale?: string;
  /** Name of the contacts page and its nav item. */
  title?: string;
  /** Extra class on the root. */
  className?: string;
}

/**
 * A full CRM screen with a dense people table, saved views, record panel,
 * companies, deals and tasks built from the same contacts data.
 */
export function CrmContacts(props: CrmContactsProps) {
  return (
    <CrmProvider {...props}>
      <CrmShell />
    </CrmProvider>
  );
}

export default CrmContacts;
