"use client";

import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import { useMemo, useState, type CSSProperties } from "react";
import { firstName, useCrm, type CrmCompany } from "./crm-context";
import {
  CrmBrandMark,
  CrmEmptyState,
  CrmPersonAvatar,
  CrmStatusTag,
} from "./crm-primitives";
import styles from "./crm-contacts.module.css";

const COMPANY_GRID_COLS =
  "240px 150px 150px 116px 132px 116px 124px 112px minmax(0, 1fr)";
const COMPANY_GRID_FLEX =
  "minmax(240px, 240fr) minmax(150px, 150fr) minmax(150px, 150fr) minmax(116px, 116fr) minmax(132px, 132fr) minmax(116px, 116fr) minmax(124px, 124fr) minmax(112px, 112fr)";

type CompanySortKey = "company" | "open" | "won" | "last";

function sortValue(company: CrmCompany, key: CompanySortKey) {
  switch (key) {
    case "company":
      return company.name.toLowerCase();
    case "open":
      return company.openPipeline;
    case "won":
      return company.won;
    case "last":
      return company.lastContactAt ?? "";
  }
}

function CompanyHeader({
  label,
  column,
  sortKey,
  align,
  sort,
  onSort,
}: {
  label: string;
  column: string;
  sortKey?: CompanySortKey;
  align?: "end";
  sort: { key: CompanySortKey; direction: "asc" | "desc" };
  onSort: (key: CompanySortKey) => void;
}) {
  const active = sortKey !== undefined && sort.key === sortKey;
  return (
    <div
      role="columnheader"
      aria-sort={
        sortKey
          ? active
            ? sort.direction === "asc"
              ? "ascending"
              : "descending"
            : "none"
          : undefined
      }
      className={styles.headCell}
      data-col={column}
      data-sticky={column === "company" ? "true" : undefined}
      data-align={align}
    >
      {sortKey ? (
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
      ) : (
        <span className={styles.headButton} data-static="true">
          <span className={styles.headLabel}>{label}</span>
        </span>
      )}
    </div>
  );
}

export function CrmCompaniesPage() {
  const { companies, openCompany, formatMoney, relativeDay } = useCrm();
  const [sort, setSort] = useState<{
    key: CompanySortKey;
    direction: "asc" | "desc";
  }>({ key: "open", direction: "desc" });

  const sorted = useMemo(() => {
    const rows = [...companies];
    rows.sort((left, right) => {
      const a = sortValue(left, sort.key);
      const b = sortValue(right, sort.key);
      let result = 0;
      if (typeof a === "number" && typeof b === "number") {
        result = a - b;
      } else {
        result = String(a).localeCompare(String(b));
      }
      return sort.direction === "asc" ? result : -result;
    });
    return rows;
  }, [companies, sort]);

  const onSort = (key: CompanySortKey) => {
    setSort((current) =>
      current.key === key
        ? {
            key,
            direction: current.direction === "asc" ? "desc" : "asc",
          }
        : { key, direction: key === "company" ? "asc" : "desc" },
    );
  };

  const style = {
    "--grid-cols": COMPANY_GRID_COLS,
    "--grid-flex": COMPANY_GRID_FLEX,
    "--grid-min": "1140px",
  } as CSSProperties;

  return (
    <div className={styles.page}>
      <div
        role="grid"
        aria-label="Companies"
        aria-rowcount={companies.length + 1}
        aria-colcount={9}
        className={[styles.grid, styles.companyGrid].join(" ")}
        style={style}
      >
        <div role="row" aria-rowindex={1} className={styles.gridHead}>
          <CompanyHeader
            label="Company"
            column="company"
            sortKey="company"
            sort={sort}
            onSort={onSort}
          />
          <CompanyHeader label="Domain" column="domain" sort={sort} onSort={onSort} />
          <CompanyHeader label="People" column="people" sort={sort} onSort={onSort} />
          <CompanyHeader label="Status" column="status" sort={sort} onSort={onSort} />
          <CompanyHeader
            label="Open pipeline"
            column="open"
            sortKey="open"
            align="end"
            sort={sort}
            onSort={onSort}
          />
          <CompanyHeader
            label="Won"
            column="won"
            sortKey="won"
            align="end"
            sort={sort}
            onSort={onSort}
          />
          <CompanyHeader label="Owner" column="owner" sort={sort} onSort={onSort} />
          <CompanyHeader
            label="Last touch"
            column="last"
            sortKey="last"
            sort={sort}
            onSort={onSort}
          />
          <div className={styles.headCell} data-fill="true" role="presentation" />
        </div>

        {sorted.map((company, index) => {
          const first = company.people[0];
          const faces = company.people.slice(0, 3);
          return (
            <div
              key={company.name}
              role="row"
              aria-rowindex={index + 2}
              aria-label={`${company.name}, ${company.people.length} people`}
              tabIndex={0}
              className={styles.row}
              onClick={() => openCompany(company.name)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  openCompany(company.name);
                }
              }}
            >
              <div
                role="gridcell"
                className={styles.cell}
                data-col="company"
                data-sticky="true"
              >
                <span className={styles.personCell}>
                  <CrmBrandMark
                    company={company.name}
                    brand={first?.brand}
                    size={20}
                  />
                  <span className={styles.personName}>{company.name}</span>
                  <span className={styles.personSub}>
                    {company.domain || "No domain"}
                  </span>
                </span>
              </div>
              <div role="gridcell" className={styles.cell} data-col="domain">
                <span className={styles.secondary}>{company.domain || "—"}</span>
              </div>
              <div role="gridcell" className={styles.cell} data-col="people">
                <span className={styles.faces}>
                  <span className={styles.stack}>
                    {faces.map((person) => (
                      <CrmPersonAvatar
                        key={person.id}
                        name={person.name}
                        src={person.avatar}
                        size={20}
                      />
                    ))}
                  </span>
                  <span className={styles.secondary}>
                    {first ? firstName(first.name) : "—"}
                  </span>
                </span>
              </div>
              <div role="gridcell" className={styles.cell} data-col="status">
                {first ? <CrmStatusTag tag={first.tag} showIcon /> : "—"}
              </div>
              <div
                role="gridcell"
                className={styles.cell}
                data-col="open"
                data-align="end"
              >
                <span
                  className={[
                    styles.tabular,
                    company.openPipeline === 0 ? styles.subtle : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  {company.openPipeline > 0
                    ? formatMoney(company.openPipeline)
                    : "None"}
                </span>
              </div>
              <div
                role="gridcell"
                className={styles.cell}
                data-col="won"
                data-align="end"
              >
                <span
                  className={[
                    styles.tabular,
                    company.won === 0 ? styles.subtle : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  {company.won > 0 ? formatMoney(company.won) : "None"}
                </span>
              </div>
              <div role="gridcell" className={styles.cell} data-col="owner">
                <span className={styles.owner}>
                  <CrmPersonAvatar
                    name={company.owner}
                    src={
                      company.owner === "Ryan Sullivan"
                        ? "/media/people/ryan-sullivan.svg"
                        : company.owner === "Tyler Reed"
                          ? "/media/people/tyler-hayes.svg"
                          : "/media/people/ava-mitchell.svg"
                    }
                    size={18}
                  />
                  <span>{firstName(company.owner)}</span>
                </span>
              </div>
              <div role="gridcell" className={styles.cell} data-col="last">
                <span className={styles.secondary}>
                  {company.lastContactAt
                    ? relativeDay(company.lastContactAt)
                    : company.lastContact}
                </span>
              </div>
              <div className={styles.cell} data-fill="true" role="presentation" />
            </div>
          );
        })}

        {companies.length === 0 ? (
          <div className={styles.gridEmpty}>
            <CrmEmptyState
              title="No companies yet"
              description="Companies appear as soon as a contact has a company."
            />
          </div>
        ) : null}
      </div>

      <footer className={styles.summary}>
        <span>{companies.length} companies</span>
        <span>Open a company to see its people</span>
      </footer>
    </div>
  );
}
