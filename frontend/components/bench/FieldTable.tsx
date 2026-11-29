"use client";

import { Fragment, useEffect, useState, type ReactNode } from "react";
import { LossTag } from "@/components/loss/icons";
import { DataValue } from "@/components/ui/DataValue";
import { Table, Td, Th } from "@/components/ui/Table";
import { labelForPath, labelForScenario } from "@/lib/mapping";
import {
  canonicalCategory,
  categoryLabel,
  DEFAULT_GROUPING_MODE,
  GROUPING_MODE_LABELS,
  groupByKey,
  loadGroupingMode,
  saveGroupingMode,
  shouldCollapse,
  type GroupingMode,
  type ReportFilter,
  type ReportRow,
} from "@/lib/report/grouping";
import {
  FATE_KIND,
  FATE_LABELS,
  groupOutcomeRows,
  groupPredictionRows,
  OUTCOME_KIND,
  OUTCOME_TAG,
  residualsFor,
  type PredictionRow,
} from "@/lib/report/fieldTable";
import type {
  Assumption,
  ConversionReport,
  PreservedEntry,
  RemovedEntry,
  ReportWarning,
  SuppliedEntry,
  ValidationReport,
} from "@/lib/report/types";

/**
 * The bench's field table (pipeline bench S2, D306; redesign §5, D-B3).
 *
 * One row per canonical field: the path in mono, the prediction in the loss iconography and its
 * `--cb-*` colour, and the reason in the engine's own words. S2 ships the prediction mode that
 * stage 3 shows before anything is submitted; S3 adds the outcome mode (with the Residual column)
 * for stage 5. The reader can order the rows outcome-first or by schema category; the choice is
 * remembered in this browser and shared with the report.
 *
 * The prediction says so in its caption: the conversion returns the binding report. The outcome
 * mode is that binding report, one row per entry, with the validation residual beside the field it
 * measured. Its ordering and filter are owned by the report toolbar above it, so the table carries
 * no toggle of its own in that mode.
 */

const MODES: GroupingMode[] = ["outcome", "category"];

function OrderToggle({ mode, onChange }: { mode: GroupingMode; onChange: (m: GroupingMode) => void }) {
  return (
    <div role="group" aria-label="Order rows by" className="inline-flex items-center gap-2 text-xs">
      <span className="text-faint">Order by</span>
      {MODES.map((m) => (
        <button
          key={m}
          type="button"
          aria-pressed={mode === m}
          onClick={() => onChange(m)}
          className={`rounded-sm border px-2 py-0.5 ${
            mode === m ? "border-line-strong text-strong" : "border-line text-muted hover:text-strong"
          }`}
        >
          {GROUPING_MODE_LABELS[m]}
        </button>
      ))}
    </div>
  );
}

function FieldCell({ row }: { row: PredictionRow }) {
  return (
    <Td>
      <span className="block font-mono text-xs text-strong">{row.path ?? row.scenario}</span>
      <span className="block text-xs text-muted">{row.label}</span>
    </Td>
  );
}

export type FieldTableProps =
  | {
      mode: "prediction";
      rows: PredictionRow[];
      /** The target the prediction is for, named in the caption. */
      targetName: string;
    }
  | {
      mode: "outcome";
      report: ConversionReport;
      rows: ReportRow[];
      validation?: ValidationReport | null;
      order: GroupingMode;
      filter: ReportFilter;
    };

export function FieldTable(props: FieldTableProps) {
  return props.mode === "prediction" ? <PredictionTable {...props} /> : <OutcomeTable {...props} />;
}

function PredictionTable({
  mode,
  rows,
  targetName,
}: {
  mode: "prediction";
  rows: PredictionRow[];
  targetName: string;
}) {
  // Start on the default so the server render matches; the stored choice applies after mount.
  const [order, setOrder] = useState<GroupingMode>(DEFAULT_GROUPING_MODE);
  useEffect(() => setOrder(loadGroupingMode()), []);
  const choose = (next: GroupingMode) => {
    setOrder(next);
    saveGroupingMode(next);
  };

  const groups = groupPredictionRows(rows, order);
  const caption = `Pre-flight ${mode} for ${targetName}`;

  return (
    <div className="space-y-2" data-testid="preflight-overlay">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm text-muted">
          A prediction of converting to <strong className="text-strong">{targetName}</strong>, from
          this file&rsquo;s contents and the format&rsquo;s capabilities. The conversion returns the
          binding report.
        </p>
        <OrderToggle mode={order} onChange={choose} />
      </div>
      {rows.length === 0 ? (
        <p className="text-sm text-faint">Nothing in this file maps to this format.</p>
      ) : (
        <Table caption={caption}>
          <thead>
            <tr>
              <Th>Field</Th>
              <Th>Prediction</Th>
              <Th>Why</Th>
            </tr>
          </thead>
          <tbody>
            {groups.map((group) => (
              <Fragment key={group.key}>
                <tr>
                  <th
                    scope="colgroup"
                    colSpan={3}
                    className="bg-well px-2 py-1 text-left text-xs font-semibold text-strong"
                  >
                    {group.heading} <span className="font-normal text-faint">({group.rows.length})</span>
                  </th>
                </tr>
                {group.rows.length === 0 ? (
                  <tr>
                    <Td className="text-faint" colSpan={3}>
                      {group.key === "drop"
                        ? "Nothing would be dropped."
                        : group.key === "recover"
                          ? "No decision needed."
                          : "Nothing would carry."}
                    </Td>
                  </tr>
                ) : (
                  group.rows.map((row) => (
                    <tr key={row.id}>
                      <FieldCell row={row} />
                      <Td>
                        <LossTag kind={FATE_KIND[row.fate]}>{FATE_LABELS[row.fate]}</LossTag>
                      </Td>
                      <Td className="text-muted">{row.detail ?? "—"}</Td>
                    </tr>
                  ))
                )}
              </Fragment>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}

// --- Outcome mode (pipeline bench S3, D307) ------------------------------------------------------

const COLS = 4;

/** The outcome group's left accent, bound to the `--cb-*` loss palette. */
const GROUP_TINT: Record<string, string> = {
  assumed: "border-cb-assumption",
  lost: "border-cb-removed",
  warned: "border-cb-warning",
  kept: "border-cb-preserve",
};

function PathCell({ code, label }: { code: ReactNode; label: string }) {
  return (
    <Td>
      <span className="block break-all font-mono text-xs text-strong">{code}</span>
      <span className="block text-xs text-muted">{label}</span>
    </Td>
  );
}

function WarningCode({ code, source }: { code: string; source: string }) {
  return (
    <code className="rounded bg-cb-warning-bg px-1.5 py-0.5 text-xs text-cb-warning" title={`source: ${source}`}>
      {code}
    </code>
  );
}

function SuppliedList({ entries }: { entries: SuppliedEntry[] }) {
  if (entries.length === 0) return null;
  return (
    <ul className="mt-1 space-y-0.5">
      {entries.map((entry) => (
        <li key={entry.path} data-testid="supplied-row" className="text-sm text-muted">
          <span className="text-cb-assumption">+ </span>
          {labelForPath(entry.path).label}
          {entry.detail ? <span className="text-faint"> — {entry.detail}</span> : null}
        </li>
      ))}
    </ul>
  );
}

function ResidualCell({ path, validation }: { path: string | null; validation?: ValidationReport | null }) {
  const residuals = residualsFor(path, validation);
  if (residuals.length === 0) {
    return (
      <Td numeric className="text-faint">
        <span aria-label="No residual measured">—</span>
      </Td>
    );
  }
  return (
    <Td numeric>
      {residuals.map((r) => (
        <span
          key={r.checkId}
          title={r.checkId}
          className={`block whitespace-nowrap ${r.status === "fail" ? "text-cb-fail" : r.status === "warn" ? "text-cb-warning" : ""}`}
        >
          {r.text}
        </span>
      ))}
    </Td>
  );
}

/** Shared row chrome: the j/k target (`data-report-row`, focusable but not in the Tab order). */
function OutcomeTr({ id, testId, children }: { id?: string; testId: string; children: ReactNode }) {
  return (
    <tr
      id={id}
      data-testid={testId}
      data-report-row
      tabIndex={-1}
      className="scroll-mt-24 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
    >
      {children}
    </tr>
  );
}

function OutcomeRow({
  row,
  report,
  validation,
  showCode = true,
}: {
  row: ReportRow;
  report: ConversionReport;
  validation?: ValidationReport | null;
  showCode?: boolean;
}) {
  const tag = (
    <Td>
      <LossTag kind={OUTCOME_KIND[row.outcome]}>{OUTCOME_TAG[row.outcome]}</LossTag>
    </Td>
  );
  switch (row.kind) {
    case "preserved": {
      const entry = row.entry as PreservedEntry;
      return (
        <OutcomeTr testId="preserved-row">
          <PathCell code={entry.path} label={labelForPath(entry.path).label} />
          {tag}
          <Td>{entry.detail ? <DataValue>{entry.detail}</DataValue> : <span className="text-faint">—</span>}</Td>
          <ResidualCell path={entry.path} validation={validation} />
        </OutcomeTr>
      );
    }
    case "removed": {
      const entry = row.entry as RemovedEntry;
      return (
        <OutcomeTr testId="removed-row">
          <PathCell code={entry.path} label={labelForPath(entry.path).label} />
          {tag}
          <Td>
            {/* The engine's reason, verbatim. */}
            <p className="text-sm text-body">{entry.reason}</p>
            {entry.detail ? (
              <div className="text-sm">
                <DataValue>{entry.detail}</DataValue>
              </div>
            ) : null}
          </Td>
          <ResidualCell path={entry.path} validation={validation} />
        </OutcomeTr>
      );
    }
    case "warned": {
      const entry = row.entry as ReportWarning;
      return (
        <OutcomeTr testId="warning-row">
          <Td>
            {showCode ? <WarningCode code={entry.code} source={entry.source} /> : <span className="text-faint">″</span>}
          </Td>
          {tag}
          <Td className="text-strong">{entry.message}</Td>
          <ResidualCell path={null} validation={validation} />
        </OutcomeTr>
      );
    }
    case "assumed": {
      if (!("scenario" in row.entry)) {
        // An orphaned supplied entry: its `from_assumption` matches nothing, yet it still renders.
        const entry = row.entry as SuppliedEntry;
        return (
          <OutcomeTr testId="assumption-row">
            <PathCell code={entry.path} label="Supplied field" />
            {tag}
            <Td>
              <p className="text-sm text-body">Recorded without a matching assumption entry in this report.</p>
              <SuppliedList entries={[entry]} />
            </Td>
            <ResidualCell path={entry.path} validation={validation} />
          </OutcomeTr>
        );
      }
      const entry = row.entry as Assumption;
      // A repair is a value transformed on request, not a fabricated one: the ⟳ mark, never ◆ (D257).
      const isRepair = entry.scenario === "repair";
      const supplied = report.supplied.filter((s) => s.from_assumption === entry.id);
      return (
        <OutcomeTr id={`assumption-${entry.id}`} testId={isRepair ? "repair-row" : "assumption-row"}>
          <PathCell
            code={entry.scenario}
            label={isRepair ? "Modified on request" : labelForScenario(entry.scenario).label}
          />
          <Td>
            {isRepair ? (
              <LossTag kind="repair">Modified on request</LossTag>
            ) : (
              <LossTag kind="assumption">{OUTCOME_TAG.assumed}</LossTag>
            )}
          </Td>
          <Td>
            <code
              className={`rounded px-1 py-0.5 text-xs ${
                isRepair ? "bg-cb-repair-bg text-cb-repair" : "bg-cb-assumption-bg text-cb-assumption"
              }`}
            >
              {entry.choice}
            </code>
            <p className="mt-1 text-sm text-body">{entry.description}</p>
            <SuppliedList entries={supplied} />
          </Td>
          <ResidualCell path={supplied[0]?.path ?? null} validation={validation} />
        </OutcomeTr>
      );
    }
  }
}

function SubgroupRow({ label, count }: { label: ReactNode; count: number }) {
  return (
    <tr data-testid="report-subgroup">
      <td colSpan={COLS} className="border-b border-line-soft bg-raised px-2 py-1 text-xs font-medium text-body">
        <span className="inline-flex flex-wrap items-center gap-2">
          {label}
          <span className="font-normal text-faint">({count})</span>
        </span>
      </td>
    </tr>
  );
}

/**
 * One outcome group's body. A repeated warning code (the trajectory flood) or a repeated removed
 * category gets a sub-header row so the run reads as one thing; every row is still a row.
 */
function GroupRows({
  groupKey,
  rows,
  report,
  validation,
  order,
}: {
  groupKey: string;
  rows: ReportRow[];
  report: ConversionReport;
  validation?: ValidationReport | null;
  order: GroupingMode;
}) {
  if (order === "outcome" && (groupKey === "warned" || groupKey === "lost")) {
    const keyOf =
      groupKey === "warned"
        ? (r: ReportRow) => (r.entry as ReportWarning).code
        : (r: ReportRow) => canonicalCategory((r.entry as RemovedEntry).path);
    const subgroups = groupByKey(rows, keyOf);
    if (shouldCollapse(subgroups)) {
      return (
        <>
          {subgroups.map((sub) => (
            <Fragment key={sub.key}>
              <SubgroupRow
                count={sub.items.length}
                label={
                  groupKey === "warned" ? (
                    <WarningCode code={sub.key} source={(sub.items[0].entry as ReportWarning).source} />
                  ) : (
                    <span className="text-strong">{categoryLabel(sub.key)}</span>
                  )
                }
              />
              {sub.items.map((row) => (
                <OutcomeRow
                  key={row.id}
                  row={row}
                  report={report}
                  validation={validation}
                  showCode={groupKey !== "warned"}
                />
              ))}
            </Fragment>
          ))}
        </>
      );
    }
  }
  return (
    <>
      {rows.map((row) => (
        <OutcomeRow key={row.id} row={row} report={report} validation={validation} />
      ))}
    </>
  );
}

function OutcomeTable({
  report,
  rows,
  validation,
  order,
  filter,
}: {
  mode: "outcome";
  report: ConversionReport;
  rows: ReportRow[];
  validation?: ValidationReport | null;
  order: GroupingMode;
  filter: ReportFilter;
}) {
  const groups = groupOutcomeRows(rows, order, filter);
  if (groups.length === 0) {
    return <p className="text-sm text-faint">No rows match this filter.</p>;
  }
  return (
    // A narrow column (a drawer open beside the record, a phone) scrolls the table sideways, so the
    // scroll box is a named, focusable region a keyboard can scroll (axe scrollable-region-focusable).
    <div
      role="region"
      aria-label={`Conversion outcome, ${report.source.format_id} to ${report.target.format_id}`}
      tabIndex={0}
      className="-mx-2 overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      data-testid="outcome-table"
    >
      <Table caption={`Conversion outcome, ${report.source.format_id} to ${report.target.format_id}`}>
        <thead>
          <tr>
            <Th>Field</Th>
            <Th>Outcome</Th>
            <Th>Detail</Th>
            <Th numeric>Residual</Th>
          </tr>
        </thead>
        {groups.map((group) => {
          const headingId = `report-section-${order}-${group.key}`;
          return (
            <tbody
              key={group.key}
              aria-labelledby={headingId}
              data-testid={order === "outcome" ? `report-section-${group.key}` : `report-section-category-${group.key}`}
            >
              <tr>
                <td
                  colSpan={COLS}
                  className={`border-b border-l-2 border-b-line bg-well px-2 py-1.5 ${GROUP_TINT[group.key] ?? "border-l-line"}`}
                >
                  <h3 id={headingId} className="text-sm font-semibold text-strong">
                    {group.heading} <span className="font-normal text-faint">({group.rows.length})</span>
                  </h3>
                </td>
              </tr>
              <GroupRows
                groupKey={group.key}
                rows={group.rows}
                report={report}
                validation={validation}
                order={order}
              />
            </tbody>
          );
        })}
      </Table>
    </div>
  );
}
