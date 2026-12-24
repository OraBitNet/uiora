"use client";

import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronsUpDown,
  CircleDot,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Star,
  Trash2,
  UsersRound,
  X,
} from "lucide-react";
import {
  useRef,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type MutableRefObject,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import type {
  CrmColumnKey,
  CrmContact,
  CrmSortKey,
  CrmTag,
} from "./crm-contacts";
import {
  ALL_COLUMNS,
  COLUMN_LABELS,
  personGridColumns,
  personGridMin,
  personGridTemplate,
  useCrm,
} from "./crm-context";
import {
  CrmBrandMark,
  CrmCheckbox,
  CrmEmptyState,
  CrmMenu,
  CrmPersonAvatar,
  CrmStatusTag,
} from "./crm-primitives";
import styles from "./crm-contacts.module.css";

const TAGS: CrmTag[] = ["Customer", "Lead", "Partner", "At risk"];
const MIN_COLUMN_WIDTH = 96;
const MAX_COLUMN_WIDTH = 380;

interface ColumnMeta {
  label: string;
  dataCol: string;
  sortKey?: CrmSortKey;
  align?: "end";
}

const COLUMN_META: Record<CrmColumnKey, ColumnMeta> = {
  company: { label: "Company", dataCol: "company", sortKey: "company" },
  status: { label: "Status", dataCol: "status", sortKey: "status" },
  owner: { label: "Owner", dataCol: "owner" },
  openPipeline: {
    label: "Open pipeline",
    dataCol: "value",
    sortKey: "openPipeline",
    align: "end",
  },
  lastTouch: { label: "Last touch", dataCol: "last", sortKey: "lastTouch" },
  email: { label: "Email", dataCol: "email" },
  source: { label: "Source", dataCol: "source" },
  phone: { label: "Phone", dataCol: "phone" },
  location: { label: "Location", dataCol: "location" },
};

function ColumnResizer({ column }: { column: CrmColumnKey }) {
  const { columnWidths, setColumnWidth } = useCrm();
  const width = columnWidths[column];

  const resize = (next: number) => {
    setColumnWidth(
      column,
      Math.min(MAX_COLUMN_WIDTH, Math.max(MIN_COLUMN_WIDTH, Math.round(next))),
    );
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLSpanElement>) => {
    event.preventDefault();
    event.stopPropagation();
    const startX = event.clientX;
    const startWidth = width;
    const move = (moveEvent: PointerEvent) => {
      resize(startWidth + moveEvent.clientX - startX);
    };
    const stop = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop);
  };

  return (
    <span
      role="separator"
      aria-orientation="vertical"
      aria-label={`Resize ${COLUMN_LABELS[column]} column`}
      aria-valuemin={MIN_COLUMN_WIDTH}
      aria-valuemax={MAX_COLUMN_WIDTH}
      aria-valuenow={width}
      tabIndex={0}
      className={styles.resize}
      onPointerDown={onPointerDown}
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          resize(width - 16);
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          resize(width + 16);
        } else if (event.key === "Home") {
          event.preventDefault();
          resize(MIN_COLUMN_WIDTH);
        } else if (event.key === "End") {
          event.preventDefault();
          resize(MAX_COLUMN_WIDTH);
        }
      }}
    />
  );
}

function HeaderCell({
  column,
  leading,
}: {
  column: CrmColumnKey | "person";
  leading?: ReactNode;
}) {
  const { sort, toggleSort } = useCrm();
  const meta: ColumnMeta =
    column === "person"
      ? { label: "Person", dataCol: "person", sortKey: "person" }
      : COLUMN_META[column];
  const active = meta.sortKey !== undefined && sort.key === meta.sortKey;
  const ariaSort = meta.sortKey
    ? active
      ? sort.direction === "asc"
        ? "ascending"
        : "descending"
      : "none"
    : undefined;

  return (
    <div
      role="columnheader"
      aria-sort={ariaSort}
      className={styles.headCell}
      data-col={meta.dataCol}
      data-sticky={column === "person" ? "true" : undefined}
      data-align={meta.align}
    >
      {leading}
      {meta.sortKey ? (
        <button
          type="button"
          className={styles.headButton}
          onClick={() => toggleSort(meta.sortKey as CrmSortKey)}
          aria-label={`Sort by ${meta.label}`}
        >
          <ChevronsUpDown size={12} className={styles.headIcon} aria-hidden="true" />
          <span className={styles.headLabel}>{meta.label}</span>
          {active ? (
            <span className={styles.headSort} aria-hidden="true">
              {sort.direction === "asc" ? (
                <ArrowUp size={12} />
              ) : (
                <ArrowDown size={12} />
              )}
            </span>
          ) : null}
        </button>
      ) : (
        <span className={styles.headButton} data-static="true">
          <span className={styles.headLabel}>{meta.label}</span>
        </span>
      )}
      {column !== "person" ? <ColumnResizer column={column} /> : null}
    </div>
  );
}

function focusRowControl(row: HTMLDivElement, direction: 1 | -1) {
  const controls = Array.from(
    row.querySelectorAll<HTMLElement>(
      'button:not([disabled]), a[href], [tabindex="0"]',
    ),
  ).filter((element) => element !== row);
  if (controls.length === 0) return;
  const current = controls.indexOf(document.activeElement as HTMLElement);
  const next =
    current === -1
      ? 0
      : (current + direction + controls.length) % controls.length;
  controls[next]?.focus();
}

function PersonRow({
  contact,
  index,
  rowRefs,
  onFocusRow,
}: {
  contact: CrmContact;
  index: number;
  rowRefs: MutableRefObject<Array<HTMLDivElement | null>>;
  onFocusRow: (index: number) => void;
}) {
  const {
    visibleColumns,
    checkedIds,
    toggleChecked,
    selectedId,
    selectContact,
    toggleStar,
    updateTag,
    formatMoney,
    openPipelineFor,
    isGoingCold,
    relativeDay,
  } = useCrm();
  const rowRef = useRef<HTMLDivElement>(null);
  const checked = checkedIds.has(contact.id);
  const cold = isGoingCold(contact);
  const pipeline = openPipelineFor(contact);

  const cell = (column: CrmColumnKey) => {
    switch (column) {
      case "company":
        return (
          <span className={styles.inlineCompany}>
            <CrmBrandMark company={contact.company} brand={contact.brand} size={18} />
            <span className={styles.truncate}>{contact.company}</span>
          </span>
        );
      case "status":
        return (
          <CrmMenu
            label={`Change status for ${contact.name}`}
            align="start"
            checkSide="end"
            menuWidth={236}
            buttonClassName={styles.cellButton}
            items={TAGS.map((tag) => ({
              id: tag,
              label: tag,
              content: <CrmStatusTag tag={tag} showIcon />,
              role: "menuitemradio" as const,
              checked: contact.tag === tag,
              onSelect: () => updateTag(contact.id, tag),
            }))}
          >
            <CrmStatusTag tag={contact.tag} showIcon />
          </CrmMenu>
        );
      case "owner":
        return (
          <span className={styles.owner}>
            <CrmPersonAvatar
              name={contact.owner}
              src={
                contact.owner === "Ryan Sullivan"
                  ? "/media/people/ryan-sullivan.svg"
                  : contact.owner === "Tyler Reed"
                    ? "/media/people/tyler-hayes.svg"
                    : "/media/people/ava-mitchell.svg"
              }
              size={18}
            />
            <span>{contact.owner}</span>
          </span>
        );
      case "openPipeline":
        return (
          <span
            className={[styles.tabular, pipeline === 0 ? styles.subtle : ""]
              .filter(Boolean)
              .join(" ")}
          >
            {pipeline > 0 ? formatMoney(pipeline) : "No open deals"}
          </span>
        );
      case "lastTouch":
        return (
          <span
            className={styles.lastCell}
            data-cold={cold ? "true" : undefined}
          >
            {contact.lastContactAt
              ? relativeDay(contact.lastContactAt)
              : contact.lastContact}
            {cold ? <span className={styles.coldTag}>Going cold</span> : null}
          </span>
        );
      case "email":
        return (
          <a
            className={styles.emailLink}
            href={`mailto:${contact.email}`}
            onClick={(event) => event.stopPropagation()}
          >
            {contact.email}
          </a>
        );
      case "source":
        return <span className={styles.subtle}>{contact.source ?? "—"}</span>;
      case "phone":
        return <span className={styles.subtle}>{contact.phone || "—"}</span>;
      case "location":
        return <span className={styles.subtle}>{contact.location || "—"}</span>;
    }
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (
      target !== event.currentTarget &&
      target.closest("button, a, input, select, textarea")
    ) {
      return;
    }
    const key = event.key;
    if (key === "j" || key === "J" || key === "ArrowDown") {
      event.preventDefault();
      onFocusRow(index + 1);
      return;
    }
    if (key === "k" || key === "K" || key === "ArrowUp") {
      event.preventDefault();
      onFocusRow(index - 1);
      return;
    }
    if (key === "Home") {
      event.preventDefault();
      onFocusRow(0);
      return;
    }
    if (key === "End") {
      event.preventDefault();
      onFocusRow(Number.MAX_SAFE_INTEGER);
      return;
    }
    if (key === "Enter") {
      event.preventDefault();
      selectContact(contact.id);
      return;
    }
    if (key === " " || key === "x" || key === "X") {
      event.preventDefault();
      toggleChecked(contact.id);
      return;
    }
    if (key === "s" || key === "S") {
      event.preventDefault();
      toggleStar(contact.id);
      return;
    }
    if (key === "ArrowLeft" || key === "ArrowRight") {
      const row = rowRef.current;
      if (!row) return;
      event.preventDefault();
      focusRowControl(row, key === "ArrowRight" ? 1 : -1);
    }
  };

  return (
    <div
      ref={(node) => {
        rowRef.current = node;
        rowRefs.current[index] = node;
      }}
      role="row"
      aria-rowindex={index + 2}
      aria-current={selectedId === contact.id ? "true" : undefined}
      aria-selected={false}
      tabIndex={0}
      className={styles.row}
      data-checked={checked ? "true" : undefined}
      onClick={(event) => {
        const target = event.target as HTMLElement;
        if (target.closest("button, a, input, select, textarea")) return;
        selectContact(contact.id);
      }}
      onKeyDown={handleKeyDown}
    >
      <div
        role="gridcell"
        className={styles.cell}
        data-col="person"
        data-sticky="true"
      >
        <span className={styles.checkWrap}>
          <CrmCheckbox
            checked={checked}
            label={`Select ${contact.name}`}
            onChange={() => toggleChecked(contact.id)}
          />
        </span>
        <span className={styles.personCell}>
          <CrmPersonAvatar
            name={contact.name}
            src={contact.avatar}
            size={28}
          />
          <span className={styles.personName}>{contact.name}</span>
          {contact.starred ? (
            <Star size={13} className={styles.starred} aria-hidden="true" />
          ) : null}
          <span className={styles.personSub}>{contact.company}</span>
        </span>
      </div>
      {visibleColumns.map((column) => {
        const meta = COLUMN_META[column];
        return (
          <div
            role="gridcell"
            className={styles.cell}
            key={column}
            data-col={meta.dataCol}
            data-align={meta.align}
          >
            {cell(column)}
          </div>
        );
      })}
      <div className={styles.cell} data-fill="true" role="presentation" />
    </div>
  );
}

export function CrmPeoplePage() {
  const {
    people,
    records,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    ownerFilter,
    setOwnerFilter,
    owners,
    view,
    setView,
    currentUser,
    isGoingCold,
    companyFilter,
    clearCompanyFilter,
    clearFilters,
    visibleColumns,
    toggleColumn,
    resetColumns,
    columnWidths,
    checkedIds,
    toggleAllChecked,
    clearChecked,
    bulkFavorite,
    bulkSetStatus,
    deleteContacts,
    searchInputRef,
    formatMoney,
    openPipelineFor,
    toast,
  } = useCrm();
  const rowRefs = useRef<Array<HTMLDivElement | null>>([]);

  const focusRow = (index: number) => {
    const bounded = Math.max(0, Math.min(people.length - 1, index));
    rowRefs.current[bounded]?.focus();
  };

  const totalOpen = people.reduce(
    (total, contact) => total + openPipelineFor(contact),
    0,
  );
  const allChecked =
    people.length > 0 && people.every((contact) => checkedIds.has(contact.id));
  const mixed = !allChecked && people.some((contact) => checkedIds.has(contact.id));
  const bulk = checkedIds.size > 0;
  const undo = toast?.undo;
  const viewOptions = [
    { value: "all" as const, label: "All contacts", count: records.length },
    {
      value: "mine" as const,
      label: "My contacts",
      count: records.filter((contact) => contact.owner === currentUser).length,
    },
    {
      value: "starred" as const,
      label: "Favorites",
      count: records.filter((contact) => contact.starred).length,
    },
    {
      value: "cold" as const,
      label: "Going cold",
      count: records.filter((contact) => isGoingCold(contact)).length,
    },
  ];

  const gridStyle = {
    "--grid-cols": personGridColumns(visibleColumns, columnWidths),
    "--grid-flex": personGridTemplate(visibleColumns, columnWidths),
    "--grid-min": `${personGridMin(visibleColumns, columnWidths)}px`,
  } as CSSProperties;

  return (
    <div className={styles.page}>
      <div className={styles.views} role="group" aria-label="Saved views">
        {viewOptions.map((option) => (
          <button
            key={option.value}
            type="button"
            className={styles.viewTab}
            aria-pressed={view === option.value}
            onClick={() => setView(option.value)}
          >
            <span>{option.label}</span>
            <span className={styles.viewCount}>{option.count}</span>
          </button>
        ))}
      </div>
      <div className={styles.toolbar} data-ss-toolbar="true">
        <div className={styles.toolStack}>
          <div className={styles.toolLayer} data-on={!bulk && !undo ? "true" : undefined}>
            <div className={styles.search}>
              <div className={styles.searchField}>
                <label htmlFor="crm-people-search">Search contacts</label>
                <div className={styles.searchShell}>
                  <Search size={16} aria-hidden="true" />
                  <input
                    ref={searchInputRef}
                    id="crm-people-search"
                    className={styles.searchInput}
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search contacts"
                    aria-label="Search contacts"
                    type="search"
                    autoComplete="off"
                    spellCheck={false}
                  />
                  {search ? (
                    <button
                      type="button"
                      className={styles.searchClear}
                      aria-label="Clear search"
                      onClick={() => setSearch("")}
                    >
                      <X size={13} aria-hidden="true" />
                    </button>
                  ) : (
                    <kbd className={styles.searchKbd}>Ctrl K</kbd>
                  )}
                </div>
              </div>
            </div>
            <div className={styles.chips}>
              <span
                className={styles.chipGroup}
                data-active={statusFilter !== "all" ? "true" : undefined}
              >
                <CrmMenu
                  label="Filter by status"
                  checkSide="end"
                  menuWidth={236}
                  buttonClassName={styles.chip}
                  items={[
                    {
                      id: "all",
                      label: "All statuses",
                      role: "menuitemradio",
                      checked: statusFilter === "all",
                      onSelect: () => setStatusFilter("all"),
                    },
                    ...TAGS.map((tag) => ({
                      id: tag,
                      label: tag,
                      content: <CrmStatusTag tag={tag} showIcon />,
                      role: "menuitemradio" as const,
                      checked: statusFilter === tag,
                      onSelect: () => setStatusFilter(tag),
                    })),
                  ]}
                >
                  <CircleDot size={14} aria-hidden="true" />
                  {statusFilter === "all" ? (
                    <span>Status</span>
                  ) : (
                    <CrmStatusTag tag={statusFilter} showIcon />
                  )}
                  <ChevronDown size={12} aria-hidden="true" />
                </CrmMenu>
                {statusFilter !== "all" ? (
                  <button
                    type="button"
                    className={styles.chipClear}
                    aria-label="Clear status filter"
                    onClick={() => setStatusFilter("all")}
                  >
                    <X size={12} aria-hidden="true" />
                  </button>
                ) : null}
              </span>
              <span
                className={styles.chipGroup}
                data-active={ownerFilter !== "all" ? "true" : undefined}
              >
                <CrmMenu
                  label="Filter by owner"
                  buttonClassName={styles.chip}
                  items={[
                    {
                      id: "all",
                      label: "All owners",
                      role: "menuitemradio",
                      checked: ownerFilter === "all",
                      onSelect: () => setOwnerFilter("all"),
                    },
                    ...owners.map((owner) => ({
                      id: owner.name,
                      label: owner.name,
                      role: "menuitemradio" as const,
                      checked: ownerFilter === owner.name,
                      onSelect: () => setOwnerFilter(owner.name),
                    })),
                  ]}
                >
                  <UsersRound size={14} aria-hidden="true" />
                  <span>{ownerFilter === "all" ? "Owner" : ownerFilter}</span>
                  <ChevronDown size={12} aria-hidden="true" />
                </CrmMenu>
                {ownerFilter !== "all" ? (
                  <button
                    type="button"
                    className={styles.chipClear}
                    aria-label="Clear owner filter"
                    onClick={() => setOwnerFilter("all")}
                  >
                    <X size={12} aria-hidden="true" />
                  </button>
                ) : null}
              </span>
              {companyFilter ? (
                <span className={styles.chipGroup} data-active="true">
                  <button
                    type="button"
                    className={styles.chip}
                    onClick={clearCompanyFilter}
                  >
                    <span>Company: {companyFilter}</span>
                    <X size={12} aria-hidden="true" />
                  </button>
                </span>
              ) : null}
            </div>
          </div>

          <div className={styles.toolLayer} data-on={bulk ? "true" : undefined}>
            <span className={styles.bulkCount}>{checkedIds.size} selected</span>
            <button
              type="button"
              className={styles.btnSecondary}
              onClick={bulkFavorite}
            >
              <Star size={14} aria-hidden="true" />
              Favorite
            </button>
            <CrmMenu
              label="Set status for selected contacts"
              buttonClassName={styles.btnSecondary}
              items={TAGS.map((tag) => ({
                id: tag,
                label: tag,
                content: <CrmStatusTag tag={tag} showIcon />,
                onSelect: () => bulkSetStatus(tag),
              }))}
            >
              <CircleDot size={14} aria-hidden="true" />
              Set status
              <ChevronDown size={12} aria-hidden="true" />
            </CrmMenu>
            <button
              type="button"
              className={styles.btnDanger}
              onClick={() => deleteContacts([...checkedIds])}
            >
              <Trash2 size={14} aria-hidden="true" />
              Delete
            </button>
            <button type="button" className={styles.btnGhost} onClick={clearChecked}>
              Clear selection
            </button>
          </div>

          <div className={styles.toolLayer} data-on={undo ? "true" : undefined}>
            <span className={styles.secondary}>{toast?.message}</span>
            <button
              type="button"
              className={styles.btnSecondary}
              onClick={() => undo?.()}
            >
              Undo
            </button>
          </div>
        </div>

        <CrmMenu
          label="Choose table columns"
          buttonClassName={`${styles.btnSecondary} ${styles.propertiesButton}`}
          items={[
            ...ALL_COLUMNS.map((column) => ({
              id: column,
              label: COLUMN_LABELS[column],
              role: "menuitemcheckbox" as const,
              checked: visibleColumns.includes(column),
              keepOpen: true,
              onSelect: () => toggleColumn(column),
            })),
            {
              id: "reset",
              label: "Reset columns",
              icon: <RotateCcw size={13} />,
              onSelect: resetColumns,
            },
          ]}
        >
          <SlidersHorizontal size={14} aria-hidden="true" />
          Properties
        </CrmMenu>
      </div>

      <div
        role="grid"
        aria-label="People"
        aria-rowcount={people.length + 1}
        aria-colcount={visibleColumns.length + 2}
        className={[styles.grid, styles.peopleGrid].join(" ")}
        style={gridStyle}
      >
        <div role="row" aria-rowindex={1} className={styles.gridHead}>
          <HeaderCell
            column="person"
            leading={
              <span className={styles.checkWrap}>
                <CrmCheckbox
                  checked={allChecked}
                  mixed={mixed}
                  label="Select all people"
                  onChange={toggleAllChecked}
                />
              </span>
            }
          />
          {visibleColumns.map((column) => (
            <HeaderCell key={column} column={column} />
          ))}
          <div className={styles.headCell} data-fill="true" role="presentation" />
        </div>

        {people.map((contact, index) => (
          <PersonRow
            key={contact.id}
            contact={contact}
            index={index}
            rowRefs={rowRefs}
            onFocusRow={focusRow}
          />
        ))}

        {people.length === 0 ? (
          <div className={styles.gridEmpty}>
            <CrmEmptyState
              title="No people match these filters"
              description="Try a different search, status, owner, or column setup."
              action={
                <button
                  type="button"
                  className={styles.btnSecondary}
                  onClick={() => {
                    clearFilters();
                    setView("all");
                  }}
                >
                  Clear filters
                </button>
              }
            />
          </div>
        ) : null}
      </div>

      <footer className={styles.summary}>
        <span>
          <span className={styles.tabular}>{people.length}</span> of{" "}
          <span className={styles.tabular}>{records.length}</span> people
        </span>
        <span>
          Open pipeline{" "}
          <strong className={styles.tabular}>{formatMoney(totalOpen)}</strong>
        </span>
      </footer>
    </div>
  );
}
