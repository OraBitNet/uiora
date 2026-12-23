"use client";

import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import { useMemo, useState, type CSSProperties } from "react";
import { firstName, useCrm, type CrmDealRow } from "./crm-context";
import { CrmBrandMark, CrmEmptyState, CrmPersonAvatar } from "./crm-primitives";
import styles from "./crm-contacts.module.css";

const DEAL_GRID_COLS =
  "220px 150px 188px 140px 120px 120px 124px minmax(0, 1fr)";
const DEAL_GRID_FLEX =
  "minmax(220px, 220fr) minmax(150px, 150fr) minmax(188px, 188fr) minmax(140px, 140fr) minmax(120px, 120fr) minmax(120px, 120fr) minmax(124px, 124fr)";

type DealSortKey =
  | "deal"
  | "company"
  | "contact"
  | "stage"
  | "amount"
  | "close"
  | "owner";

function dealSortValue(deal: CrmDealRow, key: DealSortKey) {
  switch (key) {
    case "deal":
      return deal.name.toLowerCase();
    case "company":
      return deal.company.toLowerCase();
    case "contact":
      return deal.contactName.toLowerCase();
    case "stage":
      return deal.stage;
    case "amount":
      return deal.amount;
    case "close":
      return deal.closeDate ?? "9999-12-31";
    case "owner":
      return deal.owner.toLowerCase();
  }
}

function DealHeader({
  label,
  column,
  sortKey,
  align,
  sort,
  onSort,
}: {
  label: string;
  column: string;
  sortKey: DealSortKey;
  align?: "end";
  sort: { key: DealSortKey; direction: "asc" | "desc" };
  onSort: (key: DealSortKey) => void;
}) {
  const active = sort.key === sortKey;
  return (
    <div
      role="columnheader"
      aria-sort={
        active
          ? sort.direction === "asc"
            ? "ascending"
            : "descending"
          : "none"
      }
      className={styles.headCell}
      data-col={column}
      data-sticky={column === "deal" ? "true" : undefined}
      data-align={align}
    >
      <button
        type="button"
        className={styles.headButton}
        onClick={() => onSort(sortKey)}
        aria-label={`Sort by ${label}`}
      >
        <ChevronsUpDown size={12} className={styles.headIcon} aria-hidden="true" />
        <span className={styles.headLabel}>{label}</span>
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
    </div>
  );
}

export function CrmDealsPage() {
  const {
    deals,
    stages,
    today,
    monthlyTarget,
    formatMoney,
    formatDate,
    formatMonth,
    stageName,
    selectContact,
    contactById,
  } = useCrm();
  const [stageFilter, setStageFilter] = useState<number | "all">("all");
  const [sort, setSort] = useState<{
    key: DealSortKey;
    direction: "asc" | "desc";
  }>({ key: "close", direction: "asc" });

  const stageSummary = stages.map((stage, index) => {
    const stageDeals = deals.filter((deal) => deal.stage === index);
    return {
      stage,
      index,
      count: stageDeals.length,
      amount: stageDeals.reduce((total, deal) => total + deal.amount, 0),
    };
  });
  const maxStageAmount = Math.max(1, ...stageSummary.map((entry) => entry.amount));

  const visible = useMemo(() => {
    const rows =
      stageFilter === "all"
        ? [...deals]
        : deals.filter((deal) => deal.stage === stageFilter);
    rows.sort((left, right) => {
      const a = dealSortValue(left, sort.key);
      const b = dealSortValue(right, sort.key);
      let result = 0;
      if (typeof a === "number" && typeof b === "number") {
        result = a - b;
      } else {
        result = String(a).localeCompare(String(b));
      }
      return sort.direction === "asc" ? result : -result;
    });
    return rows;
  }, [deals, sort, stageFilter]);

  const total = visible.reduce((sum, deal) => sum + deal.amount, 0);
  const wonThisMonth = deals
    .filter(
      (deal) =>
        deal.stage === stages.length - 1 &&
        deal.closeDate?.startsWith(today.slice(0, 7)),
    )
    .reduce((sum, deal) => sum + deal.amount, 0);

  const onSort = (key: DealSortKey) => {
    setSort((current) =>
      current.key === key
        ? {
            key,
            direction: current.direction === "asc" ? "desc" : "asc",
          }
        : {
            key,
            direction:
              key === "deal" || key === "company" || key === "contact"
                ? "asc"
                : "desc",
          },
    );
  };

  const style = {
    "--grid-cols": DEAL_GRID_COLS,
    "--grid-flex": DEAL_GRID_FLEX,
    "--grid-min": "1062px",
  } as CSSProperties;

  return (
    <div className={styles.page}>
      <div className={styles.stageStrip} role="group" aria-label="Deal stages">
        {stageSummary.map((entry) => (
          <button
            key={entry.stage}
            type="button"
            className={styles.stageCard}
            data-won={entry.index === stages.length - 1 ? "true" : undefined}
            aria-pressed={stageFilter === entry.index}
            onClick={() =>
              setStageFilter((current) =>
                current === entry.index ? "all" : entry.index,
              )
            }
          >
            <span className={styles.stageName}>
              <span>{entry.stage}</span>
              <span className={styles.subtle}>{entry.count}</span>
            </span>
            <span className={styles.stageSum}>{formatMoney(entry.amount)}</span>
            <span className={styles.stageBar}>
              <span
                style={{
                  transform: `scaleX(${entry.amount / maxStageAmount})`,
                }}
              />
            </span>
          </button>
        ))}
      </div>

      <div
        role="grid"
        aria-label="Deals"
        aria-rowcount={visible.length + 1}
        aria-colcount={8}
        className={[styles.grid, styles.dealGrid].join(" ")}
        style={style}
      >
        <div role="row" aria-rowindex={1} className={styles.gridHead}>
          <DealHeader
            label="Deal"
            column="deal"
            sortKey="deal"
            sort={sort}
            onSort={onSort}
          />
          <DealHeader
            label="Company"
            column="company"
            sortKey="company"
            sort={sort}
            onSort={onSort}
          />
          <DealHeader
            label="Contact"
            column="contact"
            sortKey="contact"
            sort={sort}
            onSort={onSort}
          />
          <DealHeader
            label="Stage"
            column="stage"
            sortKey="stage"
            sort={sort}
            onSort={onSort}
          />
          <DealHeader
            label="Amount"
            column="amount"
            sortKey="amount"
            align="end"
            sort={sort}
            onSort={onSort}
          />
          <DealHeader
            label="Close date"
            column="close"
            sortKey="close"
            sort={sort}
            onSort={onSort}
          />
          <DealHeader
            label="Owner"
            column="owner"
            sortKey="owner"
            sort={sort}
            onSort={onSort}
          />
          <div className={styles.headCell} data-fill="true" role="presentation" />
        </div>

        {visible.map((deal, index) => {
          const contact = contactById(deal.contactId);
          const won = deal.stage === stages.length - 1;
          return (
            <div
              key={deal.id}
              role="row"
              aria-rowindex={index + 2}
              aria-label={`${deal.name}, ${deal.company}, ${stageName(deal)}`}
              tabIndex={0}
              className={styles.row}
              onClick={() => selectContact(deal.contactId)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  selectContact(deal.contactId);
                }
              }}
            >
              <div
                role="gridcell"
                className={styles.cell}
                data-col="deal"
                data-sticky="true"
              >
                <span className={styles.personCell}>
                  <CrmBrandMark
                    company={deal.company}
                    brand={contact?.brand}
                    size={18}
                  />
                  <span className={styles.personName}>{deal.name}</span>
                  <span className={styles.personSub}>{deal.company}</span>
                </span>
              </div>
              <div role="gridcell" className={styles.cell} data-col="company">
                <span className={styles.secondary}>{deal.company}</span>
              </div>
              <div role="gridcell" className={styles.cell} data-col="contact">
                <span className={styles.inlineCompany}>
                  <CrmPersonAvatar
                    name={deal.contactName}
                    src={contact?.avatar}
                    size={18}
                  />
                  <span className={styles.truncate}>{deal.contactName}</span>
                </span>
              </div>
              <div role="gridcell" className={styles.cell} data-col="stage">
                <span className={styles.stageBadge} data-stage={deal.stage} data-won={won ? "true" : undefined}>
                  {stageName(deal)}
                </span>
              </div>
              <div
                role="gridcell"
                className={styles.cell}
                data-col="amount"
                data-align="end"
              >
                <span className={styles.tabular}>{formatMoney(deal.amount)}</span>
              </div>
              <div role="gridcell" className={styles.cell} data-col="close">
                <span className={styles.secondary}>
                  {deal.closeDate ? formatDate(deal.closeDate) : "—"}
                </span>
              </div>
              <div role="gridcell" className={styles.cell} data-col="owner">
                <span className={styles.owner}>
                  <CrmPersonAvatar
                    name={deal.owner}
                    src={
                      deal.owner === "Ryan Sullivan"
                        ? "/media/people/ryan-sullivan.svg"
                        : deal.owner === "Tyler Reed"
                          ? "/media/people/tyler-hayes.svg"
                          : "/media/people/ava-mitchell.svg"
                    }
                    size={18}
                  />
                  <span>{firstName(deal.owner)}</span>
                </span>
              </div>
              <div className={styles.cell} data-fill="true" role="presentation" />
            </div>
          );
        })}

        {visible.length === 0 ? (
          <div className={styles.gridEmpty}>
            <CrmEmptyState
              title="No deals in this stage"
              description="Choose another stage or clear the stage filter."
            />
          </div>
        ) : null}
      </div>

      <footer className={styles.summary}>
        <span>
          {visible.length} deals, {formatMoney(total)}
        </span>
        <span>
          Won in {formatMonth(today)} {formatMoney(wonThisMonth)} of{" "}
          {formatMoney(monthlyTarget)}
        </span>
      </footer>
    </div>
  );
}
