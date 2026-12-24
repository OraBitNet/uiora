"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { sampleContacts, sampleOwners, sampleTasks } from "./crm.data";
import type {
  CrmColumnKey,
  CrmContact,
  CrmContactsProps,
  CrmOwner,
  CrmDeal,
  CrmPage,
  CrmSortKey,
  CrmTag,
  CrmTask,
  CrmView,
} from "./crm-contacts";

const DEFAULT_STAGES = ["Qualified", "Proposal", "Negotiation", "Won"];
const COLD_AFTER_DAYS = 14;

export const ALL_COLUMNS: CrmColumnKey[] = [
  "company",
  "status",
  "owner",
  "openPipeline",
  "lastTouch",
  "email",
  "source",
  "phone",
  "location",
];

export const COLUMN_LABELS: Record<CrmColumnKey, string> = {
  company: "Company",
  status: "Status",
  owner: "Owner",
  openPipeline: "Open pipeline",
  lastTouch: "Last touch",
  email: "Email",
  source: "Source",
  phone: "Phone",
  location: "Location",
};

const DEFAULT_COLUMN_WIDTHS: Record<CrmColumnKey, number> = {
  company: 168,
  status: 116,
  owner: 140,
  openPipeline: 144,
  lastTouch: 184,
  email: 210,
  source: 110,
  phone: 140,
  location: 140,
};

export const PERSON_COLUMN_WIDTH = 236;

const TAG_ORDER: Record<CrmTag, number> = {
  Customer: 0,
  Lead: 1,
  Partner: 2,
  "At risk": 3,
};

export interface CrmCompany {
  name: string;
  domain: string;
  people: CrmContact[];
  owner: string;
  openPipeline: number;
  won: number;
  lastContact: string;
  lastContactAt?: string;
}

export interface CrmDealRow extends CrmDeal {
  contactId: string;
  contactName: string;
  company: string;
  owner: string;
}

export interface CrmToast {
  id: number;
  message: string;
  undo?: () => void;
}

interface CrmContextValue {
  records: CrmContact[];
  people: CrmContact[];
  companies: CrmCompany[];
  deals: CrmDealRow[];
  tasks: CrmTask[];
  owners: NonNullable<CrmContactsProps["owners"]>;
  stages: string[];
  today: string;
  workspace: string;
  workspaceOptions: string[];
  changeWorkspace: (workspace: string) => void;
  monthlyTarget: number;
  currency: string;
  locale: string;
  title: string;
  currentUser: string;
  currentUserEmail: string;
  changeCurrentUser: (user: CrmOwner) => void;
  className?: string;
  page: CrmPage;
  setPage: (page: CrmPage) => void;
  view: CrmView;
  setView: (view: CrmView) => void;
  search: string;
  setSearch: (value: string) => void;
  statusFilter: CrmTag | "all";
  setStatusFilter: (value: CrmTag | "all") => void;
  ownerFilter: string;
  setOwnerFilter: (value: string) => void;
  companyFilter: string | null;
  clearCompanyFilter: () => void;
  clearFilters: () => void;
  sort: { key: CrmSortKey; direction: "asc" | "desc" };
  toggleSort: (key: CrmSortKey) => void;
  visibleColumns: CrmColumnKey[];
  toggleColumn: (column: CrmColumnKey) => void;
  resetColumns: () => void;
  columnWidths: Record<CrmColumnKey, number>;
  setColumnWidth: (column: CrmColumnKey, width: number) => void;
  checkedIds: Set<string>;
  toggleChecked: (id: string) => void;
  toggleAllChecked: () => void;
  clearChecked: () => void;
  selectedId: string | undefined;
  selectedContact: CrmContact | undefined;
  recordOpen: boolean;
  recordMode: "record" | "new";
  selectContact: (id: string) => void;
  openRecord: (id?: string) => void;
  closeRecord: () => void;
  toggleRecord: () => void;
  startNewContact: () => void;
  cancelNewContact: () => void;
  searchInputRef: RefObject<HTMLInputElement | null>;
  toast: CrmToast | null;
  announce: (message: string) => void;
  copyText: (value: string, successMessage: string) => Promise<void>;
  copyTableCsv: () => Promise<void>;
  updateTag: (id: string, tag: CrmTag) => void;
  updateOwner: (id: string, owner: string) => void;
  toggleStar: (id: string) => void;
  logCall: (id: string) => void;
  addNote: (id: string, body: string) => void;
  updateDealStage: (contactId: string, dealId: string, stage: number) => void;
  createContact: (input: NewContactInput) => void;
  deleteContacts: (ids: string[]) => void;
  bulkFavorite: () => void;
  bulkSetStatus: (tag: CrmTag) => void;
  addTask: (title: string) => void;
  toggleTask: (id: string, done: boolean) => void;
  openCompany: (company: string) => void;
  formatMoney: (value: number) => string;
  formatDate: (iso: string) => string;
  formatMonth: (iso: string) => string;
  relativeDay: (iso: string) => string;
  dueLabel: (iso: string, done?: boolean) => string;
  isGoingCold: (contact: CrmContact) => boolean;
  openPipelineFor: (contact: CrmContact) => number;
  wonFor: (contact: CrmContact) => number;
  stageName: (deal: CrmDeal) => string;
  contactById: (id: string) => CrmContact | undefined;
}

export interface NewContactInput {
  name: string;
  email: string;
  company: string;
  tag: CrmTag;
  owner: string;
}

const CrmContext = createContext<CrmContextValue | null>(null);

function parseDay(iso: string | undefined): number | undefined {
  if (!iso) return undefined;
  const value = Date.parse(`${iso}T00:00:00Z`);
  return Number.isNaN(value) ? undefined : value;
}

function dayDiff(from: string, to: string | undefined): number | undefined {
  const start = parseDay(from);
  const end = parseDay(to);
  if (start === undefined || end === undefined) return undefined;
  return Math.round((start - end) / 86_400_000);
}

function contactInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function sameContact(contact: CrmContact, query: string): boolean {
  if (!query) return true;
  const haystack = [
    contact.name,
    contact.company,
    contact.email,
    contact.role,
    contact.owner,
  ]
    .join(" ")
    .toLowerCase();
  return haystack.includes(query.toLowerCase());
}

function csvCell(value: string): string {
  return /[",\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
}

function nextId(prefix: string): string {
  const id = globalThis.crypto?.randomUUID?.();
  return id ? `${prefix}-${id}` : `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function providerDefaults(
  props: CrmContactsProps,
): Required<
  Pick<
    CrmContactsProps,
    | "currentUser"
    | "currentUserEmail"
    | "today"
    | "workspace"
    | "workspaceOptions"
    | "monthlyTarget"
    | "defaultView"
    | "defaultPage"
    | "currency"
    | "locale"
    | "title"
  >
> &
  Pick<CrmContactsProps, "className" | "workspaceOptions"> {
  return {
    currentUser: props.currentUser ?? "Ryan Sullivan",
    currentUserEmail: props.currentUserEmail ?? "ryan@vela.so",
    today: props.today ?? "2026-11-12",
    workspace: props.workspace ?? "Vela",
    workspaceOptions: props.workspaceOptions ?? [],
    monthlyTarget: props.monthlyTarget ?? 250000,
    defaultView: props.defaultView ?? "all",
    defaultPage: props.defaultPage ?? "people",
    currency: props.currency ?? "USD",
    locale: props.locale ?? "en-US",
    title: props.title ?? "Contacts",
    className: props.className,
  };
}

export function CrmProvider({
  children,
  ...props
}: CrmContactsProps & { children: ReactNode }) {
  const defaults = providerDefaults(props);
  const initialContacts = props.defaultContacts ?? sampleContacts;
  const initialTasks = props.defaultTasks ?? sampleTasks;
  const [localContacts, setLocalContacts] = useState<CrmContact[]>(() => initialContacts);
  const [tasks, setTasks] = useState<CrmTask[]>(() => initialTasks);
  const [workspace, setWorkspace] = useState(defaults.workspace);
  const [currentUser, setCurrentUser] = useState(defaults.currentUser);
  const [page, setPage] = useState<CrmPage>(defaults.defaultPage);
  const [view, setView] = useState<CrmView>(defaults.defaultView);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<CrmTag | "all">("all");
  const [ownerFilter, setOwnerFilter] = useState("all");
  const [companyFilter, setCompanyFilter] = useState<string | null>(null);
  const [sort, setSort] = useState<{
    key: CrmSortKey;
    direction: "asc" | "desc";
  }>({ key: "lastTouch", direction: "desc" });
  const [visibleColumns, setVisibleColumns] = useState<CrmColumnKey[]>([
    "company",
    "status",
    "openPipeline",
    "lastTouch",
  ]);
  const [columnWidths, setColumnWidths] =
    useState<Record<CrmColumnKey, number>>(DEFAULT_COLUMN_WIDTHS);
  const [checkedIds, setCheckedIds] = useState<Set<string>>(() => new Set());
  const [internalSelectedId, setInternalSelectedId] = useState<string | undefined>(
    () =>
      props.defaultSelectedId ??
      (props.contacts ?? props.defaultContacts ?? sampleContacts)[0]?.id,
  );
  const [recordOpen, setRecordOpen] = useState(false);
  const [recordMode, setRecordMode] = useState<"record" | "new">("record");
  const [toast, setToast] = useState<CrmToast | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const lastDeleted = useRef<{ contacts: CrmContact[]; indices: number[] } | null>(
    null,
  );
  const records = props.contacts ?? localContacts;
  const selectedId =
    props.selectedId !== undefined
      ? props.selectedId || undefined
      : internalSelectedId;
  const selectedContact = records.find((contact) => contact.id === selectedId);
  const stages = props.stages ?? DEFAULT_STAGES;
  const owners = props.owners ?? sampleOwners;
  const workspaceOptions = defaults.workspaceOptions.length > 0
    ? defaults.workspaceOptions
    : [defaults.workspace, "Northstar", "Arc Studio"];
  const userOptions = props.userOptions ?? owners;

  const announce = useCallback((message: string) => {
    setToast({ id: Date.now(), message });
  }, []);

  const changeWorkspace = useCallback(
    (next: string) => {
      setWorkspace(next);
      props.onWorkspaceChange?.(next);
    },
    [props.onWorkspaceChange],
  );

  const changeCurrentUser = useCallback(
    (next: CrmOwner) => {
      setCurrentUser(next.name);
      props.onCurrentUserChange?.(next);
    },
    [props.onCurrentUserChange],
  );

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    if (!selectedId) return;
    if (!records.some((contact) => contact.id === selectedId)) {
      if (props.selectedId === undefined) setInternalSelectedId(undefined);
      setRecordOpen(false);
    }
  }, [props.selectedId, records, selectedId]);

  const commitContacts = useCallback(
    (next: CrmContact[]) => {
      if (props.contacts === undefined) setLocalContacts(next);
      props.onContactsChange?.(next);
    },
    [props.contacts, props.onContactsChange],
  );

  const updateContact = useCallback(
    (id: string, updater: (contact: CrmContact) => CrmContact) => {
      commitContacts(
        records.map((contact) => (contact.id === id ? updater(contact) : contact)),
      );
    },
    [commitContacts, records],
  );

  const formatMoney = useCallback(
    (value: number) =>
      new Intl.NumberFormat(defaults.locale, {
        style: "currency",
        currency: defaults.currency,
        maximumFractionDigits: 0,
      }).format(value),
    [defaults.currency, defaults.locale],
  );

  const formatDate = useCallback(
    (iso: string) => {
      const value = parseDay(iso);
      if (value === undefined) return iso;
      return new Intl.DateTimeFormat(defaults.locale, {
        month: "short",
        day: "numeric",
      }).format(new Date(value));
    },
    [defaults.locale],
  );

  const formatMonth = useCallback(
    (iso: string) => {
      const value = parseDay(iso);
      if (value === undefined) return iso;
      return new Intl.DateTimeFormat(defaults.locale, { month: "long" }).format(
        new Date(value),
      );
    },
    [defaults.locale],
  );

  const relativeDay = useCallback(
    (iso: string) => {
      const diff = dayDiff(defaults.today, iso);
      if (diff === 0) return "Today";
      if (diff === 1) return "Yesterday";
      if (diff === -1) return "Tomorrow";
      return formatDate(iso);
    },
    [defaults.today, formatDate],
  );

  const dueLabel = useCallback(
    (iso: string, done = false) => {
      const diff = dayDiff(defaults.today, iso);
      if (done) return relativeDay(iso);
      if (diff !== undefined && diff > 0) return `Overdue, ${formatDate(iso)}`;
      return relativeDay(iso);
    },
    [defaults.today, formatDate, relativeDay],
  );

  const isGoingCold = useCallback(
    (contact: CrmContact) => {
      if (!contact.lastContactAt) return false;
      const diff = dayDiff(defaults.today, contact.lastContactAt);
      return diff !== undefined && diff > COLD_AFTER_DAYS;
    },
    [defaults.today],
  );

  const openPipelineFor = useCallback(
    (contact: CrmContact) =>
      contact.deals.reduce(
        (total, deal) => total + (deal.stage < stages.length - 1 ? deal.amount : 0),
        0,
      ),
    [stages.length],
  );

  const wonFor = useCallback(
    (contact: CrmContact) =>
      contact.deals.reduce(
        (total, deal) => total + (deal.stage === stages.length - 1 ? deal.amount : 0),
        0,
      ),
    [stages.length],
  );

  const stageName = useCallback(
    (deal: CrmDeal) => stages[deal.stage] ?? `Stage ${deal.stage + 1}`,
    [stages],
  );

  const contactById = useCallback(
    (id: string) => records.find((contact) => contact.id === id),
    [records],
  );

  const people = useMemo(() => {
    const filtered = records.filter((contact) => {
      if (view === "mine" && contact.owner !== currentUser) return false;
      if (view === "starred" && !contact.starred) return false;
      if (view === "cold" && !isGoingCold(contact)) return false;
      if (statusFilter !== "all" && contact.tag !== statusFilter) return false;
      if (ownerFilter !== "all" && contact.owner !== ownerFilter) return false;
      if (companyFilter && contact.company !== companyFilter) return false;
      return sameContact(contact, search);
    });

    return [...filtered].sort((left, right) => {
      let comparison = 0;
      switch (sort.key) {
        case "person":
          comparison = left.name.localeCompare(right.name, defaults.locale);
          break;
        case "company":
          comparison = left.company.localeCompare(right.company, defaults.locale);
          break;
        case "status":
          comparison = TAG_ORDER[left.tag] - TAG_ORDER[right.tag];
          break;
        case "openPipeline":
          comparison = openPipelineFor(left) - openPipelineFor(right);
          break;
        case "lastTouch":
          comparison =
            (parseDay(left.lastContactAt) ?? 0) - (parseDay(right.lastContactAt) ?? 0);
          break;
      }
      return sort.direction === "asc" ? comparison : -comparison;
    });
  }, [
    companyFilter,
    currentUser,
    defaults.locale,
    isGoingCold,
    openPipelineFor,
    ownerFilter,
    records,
    search,
    sort.direction,
    sort.key,
    statusFilter,
    view,
  ]);

  const companies = useMemo(() => {
    const groups = new Map<string, CrmContact[]>();
    for (const contact of records) {
      const key = contact.company.trim() || "Not added";
      const group = groups.get(key) ?? [];
      group.push(contact);
      groups.set(key, group);
    }
    return [...groups.entries()]
      .map(([name, group]): CrmCompany => {
        const latest = [...group].sort(
          (left, right) =>
            (parseDay(right.lastContactAt) ?? 0) -
            (parseDay(left.lastContactAt) ?? 0),
        )[0];
        return {
          name,
          domain: group.find((contact) => contact.domain)?.domain ?? "",
          people: group,
          owner: group[0]?.owner ?? "",
          openPipeline: group.reduce(
            (total, contact) => total + openPipelineFor(contact),
            0,
          ),
          won: group.reduce((total, contact) => total + wonFor(contact), 0),
          lastContact: latest?.lastContact ?? "No touch",
          lastContactAt: latest?.lastContactAt,
        };
      })
      .sort(
        (left, right) =>
          right.openPipeline - left.openPipeline ||
          left.name.localeCompare(right.name, defaults.locale),
      );
  }, [defaults.locale, openPipelineFor, records, wonFor]);

  const deals = useMemo(
    () =>
      records.flatMap((contact) =>
        contact.deals.map(
          (deal): CrmDealRow => ({
            ...deal,
            contactId: contact.id,
            contactName: contact.name,
            company: contact.company,
            owner: contact.owner,
          }),
        ),
      ),
    [records],
  );

  const toggleSort = useCallback((key: CrmSortKey) => {
    setSort((current) =>
      current.key === key
        ? { key, direction: current.direction === "asc" ? "desc" : "asc" }
        : { key, direction: key === "person" || key === "company" ? "asc" : "desc" },
    );
  }, []);

  const toggleColumn = useCallback((column: CrmColumnKey) => {
    setVisibleColumns((current) => {
      if (current.includes(column)) {
        return current.filter((entry) => entry !== column);
      }
      return ALL_COLUMNS.filter((entry) => [...current, column].includes(entry));
    });
  }, []);

  const resetColumns = useCallback(() => {
    setVisibleColumns(["company", "status", "openPipeline", "lastTouch"]);
    setColumnWidths(DEFAULT_COLUMN_WIDTHS);
  }, []);

  const setColumnWidth = useCallback((column: CrmColumnKey, width: number) => {
    setColumnWidths((current) => ({ ...current, [column]: width }));
  }, []);

  const toggleChecked = useCallback((id: string) => {
    setCheckedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const toggleAllChecked = useCallback(() => {
    setCheckedIds((current) => {
      const allChecked = people.length > 0 && people.every((contact) => current.has(contact.id));
      const next = new Set(current);
      for (const contact of people) {
        if (allChecked) next.delete(contact.id);
        else next.add(contact.id);
      }
      return next;
    });
  }, [people]);

  const clearChecked = useCallback(() => setCheckedIds(new Set()), []);

  const selectContact = useCallback(
    (id: string) => {
      if (props.selectedId === undefined) setInternalSelectedId(id);
      props.onSelectedChange?.(id);
      setRecordMode("record");
      setRecordOpen(true);
    },
    [props.onSelectedChange, props.selectedId],
  );

  const openRecord = useCallback(
    (id?: string) => {
      const next = id ?? selectedId ?? records[0]?.id;
      if (next) selectContact(next);
      else setRecordOpen(true);
    },
    [records, selectContact, selectedId],
  );

  const closeRecord = useCallback(() => {
    setRecordOpen(false);
    setRecordMode("record");
    if (props.selectedId !== undefined) props.onSelectedChange?.("");
    else setInternalSelectedId(undefined);
  }, [props.onSelectedChange, props.selectedId]);

  const toggleRecord = useCallback(() => {
    setRecordMode("record");
    setRecordOpen((open) => {
      if (!open && !selectedId && records[0]) {
        if (props.selectedId === undefined) setInternalSelectedId(records[0].id);
        props.onSelectedChange?.(records[0].id);
      }
      return !open;
    });
  }, [props.onSelectedChange, props.selectedId, records, selectedId]);

  const startNewContact = useCallback(() => {
    setRecordMode("new");
    setRecordOpen(true);
  }, []);

  const cancelNewContact = useCallback(() => {
    setRecordMode("record");
    if (!selectedId) setRecordOpen(false);
  }, [selectedId]);

  const copyText = useCallback(
    async (value: string, successMessage: string) => {
      try {
        if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
        await navigator.clipboard.writeText(value);
        announce(successMessage);
      } catch {
        announce("Copy failed");
      }
    },
    [announce],
  );

  const copyTableCsv = useCallback(async () => {
    const columns = visibleColumns;
    const header = [
      "Person",
      ...columns.map((column) => COLUMN_LABELS[column]),
    ];
    const rows = people.map((contact) => {
      const values = [
        contact.name,
        ...columns.map((column) => {
          switch (column) {
            case "company":
              return contact.company;
            case "status":
              return contact.tag;
            case "owner":
              return contact.owner;
            case "openPipeline":
              return openPipelineFor(contact) ? formatMoney(openPipelineFor(contact)) : "No open deals";
            case "lastTouch":
              return relativeDay(contact.lastContactAt ?? "");
            case "email":
              return contact.email;
            case "source":
              return contact.source ?? "";
            case "phone":
              return contact.phone;
            case "location":
              return contact.location;
            default:
              return "";
          }
        }),
      ];
      return values.map(csvCell).join(",");
    });
    await copyText([header.map(csvCell).join(","), ...rows].join("\n"), "Table copied as CSV");
  }, [copyText, formatMoney, openPipelineFor, people, relativeDay, visibleColumns]);

  const updateTag = useCallback(
    (id: string, tag: CrmTag) => {
      updateContact(id, (contact) => ({ ...contact, tag }));
      announce(`Status changed to ${tag}`);
    },
    [announce, updateContact],
  );

  const updateOwner = useCallback(
    (id: string, owner: string) => {
      updateContact(id, (contact) => ({ ...contact, owner }));
      announce(`Owner changed to ${owner}`);
    },
    [announce, updateContact],
  );

  const toggleStar = useCallback(
    (id: string) => {
      let starred = false;
      updateContact(id, (contact) => {
        starred = !contact.starred;
        return { ...contact, starred };
      });
      announce(starred ? "Added to favorites" : "Removed from favorites");
    },
    [announce, updateContact],
  );

  const logCall = useCallback(
    (id: string) => {
      updateContact(id, (contact) => ({
        ...contact,
        lastContact: "Today",
        lastContactAt: defaults.today,
        activity: [
          {
            id: nextId("activity-call"),
            kind: "call",
            title: "Logged a call",
            body: `Called ${contact.name}.`,
            at: "Today",
            author: currentUser,
            date: defaults.today,
            via: "Phone",
          },
          ...contact.activity,
        ],
      }));
      announce("Call logged");
    },
    [announce, currentUser, defaults.today, updateContact],
  );

  const addNote = useCallback(
    (id: string, body: string) => {
      const trimmed = body.trim();
      if (!trimmed) return;
      updateContact(id, (contact) => ({
        ...contact,
        lastContact: "Today",
        lastContactAt: defaults.today,
        activity: [
          {
            id: nextId("activity-note"),
            kind: "note",
            title: "Note",
            body: trimmed,
            at: "Today",
            author: currentUser,
            date: defaults.today,
          },
          ...contact.activity,
        ],
      }));
      announce("Note saved");
    },
    [announce, currentUser, defaults.today, updateContact],
  );

  const updateDealStage = useCallback(
    (contactId: string, dealId: string, stage: number) => {
      updateContact(contactId, (contact) => ({
        ...contact,
        deals: contact.deals.map((deal) =>
          deal.id === dealId ? { ...deal, stage } : deal,
        ),
      }));
      announce(`Deal moved to ${stages[stage] ?? `Stage ${stage + 1}`}`);
    },
    [announce, stages, updateContact],
  );

  const createContact = useCallback(
    (input: NewContactInput) => {
      const id = nextId("contact");
      const contact: CrmContact = {
        id,
        name: input.name.trim(),
        role: "Contact",
        company: input.company.trim(),
        email: input.email.trim(),
        phone: "",
        location: "",
        owner: input.owner,
        tag: input.tag,
        lastContact: "Today",
        lastContactAt: defaults.today,
        deals: [],
        activity: [],
      };
      commitContacts([contact, ...records]);
      if (props.selectedId === undefined) setInternalSelectedId(id);
      props.onSelectedChange?.(id);
      setRecordMode("record");
      setRecordOpen(true);
      announce("Contact created");
    },
    [
      announce,
      commitContacts,
      defaults.today,
      props.onSelectedChange,
      props.selectedId,
      records,
    ],
  );

  const deleteContacts = useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      const selected = new Set(ids);
      const deleted: CrmContact[] = [];
      const indices: number[] = [];
      records.forEach((contact, index) => {
        if (selected.has(contact.id)) {
          deleted.push(contact);
          indices.push(index);
        }
      });
      lastDeleted.current = { contacts: deleted, indices };
      commitContacts(records.filter((contact) => !selected.has(contact.id)));
      setCheckedIds((current) => {
        const next = new Set(current);
        for (const id of ids) next.delete(id);
        return next;
      });
      if (selectedId && selected.has(selectedId)) {
        if (props.selectedId === undefined) setInternalSelectedId(undefined);
        props.onSelectedChange?.("");
        setRecordOpen(false);
      }
      setToast({
        id: Date.now(),
        message: deleted.length === 1 ? "Contact deleted" : `${deleted.length} contacts deleted`,
        undo: () => {
          const current = records.filter((contact) => !selected.has(contact.id));
          const restored = [...current];
          deleted.forEach((contact, index) => {
            restored.splice(Math.min(indices[index] ?? restored.length, restored.length), 0, contact);
          });
          commitContacts(restored);
          lastDeleted.current = null;
          announce("Contact restored");
        },
      });
    },
    [
      announce,
      commitContacts,
      props.onSelectedChange,
      props.selectedId,
      records,
      selectedId,
    ],
  );

  const bulkFavorite = useCallback(() => {
    if (checkedIds.size === 0) return;
    commitContacts(
      records.map((contact) =>
        checkedIds.has(contact.id) ? { ...contact, starred: true } : contact,
      ),
    );
    announce(`${checkedIds.size} contacts added to favorites`);
  }, [announce, checkedIds, commitContacts, records]);

  const bulkSetStatus = useCallback(
    (tag: CrmTag) => {
      if (checkedIds.size === 0) return;
      commitContacts(
        records.map((contact) =>
          checkedIds.has(contact.id) ? { ...contact, tag } : contact,
        ),
      );
      announce(`${checkedIds.size} contacts set to ${tag}`);
    },
    [announce, checkedIds, commitContacts, records],
  );

  const addTask = useCallback(
    (title: string) => {
      const trimmed = title.trim();
      if (!trimmed) return;
      const contactId = selectedId ?? records[0]?.id;
      if (!contactId) return;
      const next = [
        ...tasks,
        {
          id: nextId("task"),
          title: trimmed,
          contactId,
          due: defaults.today,
        },
      ];
      setTasks(next);
      props.onTasksChange?.(next);
      announce("Task added");
    },
    [announce, defaults.today, props.onTasksChange, records, selectedId, tasks],
  );

  const toggleTask = useCallback(
    (id: string, done: boolean) => {
      const next = tasks.map((task) => (task.id === id ? { ...task, done } : task));
      setTasks(next);
      props.onTasksChange?.(next);
      announce(done ? "Task completed" : "Task reopened");
    },
    [announce, props.onTasksChange, tasks],
  );

  const openCompany = useCallback(
    (company: string) => {
      const contact = records.find((entry) => entry.company === company);
      setCompanyFilter(company);
      setPage("people");
      setView("all");
      if (contact) selectContact(contact.id);
    },
    [records, selectContact],
  );

  const clearFilters = useCallback(() => {
    setSearch("");
    setStatusFilter("all");
    setOwnerFilter("all");
    setCompanyFilter(null);
  }, []);

  const clearCompanyFilter = useCallback(() => setCompanyFilter(null), []);

  const value: CrmContextValue = {
    records,
    people,
    companies,
    deals,
    tasks,
    owners,
    stages,
    today: defaults.today,
    workspace,
    workspaceOptions,
    changeWorkspace,
    monthlyTarget: defaults.monthlyTarget,
    currency: defaults.currency,
    locale: defaults.locale,
    title: defaults.title,
    currentUser,
    currentUserEmail:
      userOptions.find((user) => user.name === currentUser)?.email ??
      defaults.currentUserEmail,
    changeCurrentUser,
    className: defaults.className,
    page,
    setPage,
    view,
    setView,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    ownerFilter,
    setOwnerFilter,
    companyFilter,
    clearCompanyFilter,
    clearFilters,
    sort,
    toggleSort,
    visibleColumns,
    toggleColumn,
    resetColumns,
    columnWidths,
    setColumnWidth,
    checkedIds,
    toggleChecked,
    toggleAllChecked,
    clearChecked,
    selectedId,
    selectedContact,
    recordOpen,
    recordMode,
    selectContact,
    openRecord,
    closeRecord,
    toggleRecord,
    startNewContact,
    cancelNewContact,
    searchInputRef,
    toast,
    announce,
    copyText,
    copyTableCsv,
    updateTag,
    updateOwner,
    toggleStar,
    logCall,
    addNote,
    updateDealStage,
    createContact,
    deleteContacts,
    bulkFavorite,
    bulkSetStatus,
    addTask,
    toggleTask,
    openCompany,
    formatMoney,
    formatDate,
    formatMonth,
    relativeDay,
    dueLabel,
    isGoingCold,
    openPipelineFor,
    wonFor,
    stageName,
    contactById,
  };

  return <CrmContext.Provider value={value}>{children}</CrmContext.Provider>;
}

export function useCrm(): CrmContextValue {
  const value = useContext(CrmContext);
  if (!value) throw new Error("useCrm must be used inside CrmProvider");
  return value;
}

export function contactDisplayName(contact: CrmContact): string {
  return contact.name || contactInitials(contact.email) || "Unnamed";
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

export function personGridTemplate(
  visibleColumns: CrmColumnKey[],
  columnWidths: Record<CrmColumnKey, number>,
): string {
  return [
    PERSON_COLUMN_WIDTH,
    ...visibleColumns.map((column) => columnWidths[column]),
  ]
    .map((width) => `minmax(${width}px, ${width}fr)`)
    .join(" ");
}

export function personGridColumns(
  visibleColumns: CrmColumnKey[],
  columnWidths: Record<CrmColumnKey, number>,
): string {
  return [
    PERSON_COLUMN_WIDTH,
    ...visibleColumns.map((column) => columnWidths[column]),
  ]
    .map((width) => `${width}px`)
    .join(" ")
    .concat(" minmax(0, 1fr)");
}

export function personGridMin(
  visibleColumns: CrmColumnKey[],
  columnWidths: Record<CrmColumnKey, number>,
): number {
  return [
    PERSON_COLUMN_WIDTH,
    ...visibleColumns.map((column) => columnWidths[column]),
  ].reduce((total, width) => total + width, 0);
}
