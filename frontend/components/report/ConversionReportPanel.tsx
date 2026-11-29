import { useMemo, useRef, useState } from "react";
import { FieldTable } from "@/components/bench/FieldTable";
import {
  countByFilter,
  loadGroupingMode,
  saveGroupingMode,
  type GroupingMode,
  type ReportFilter,
} from "@/lib/report/grouping";
import { outcomeRows } from "@/lib/report/fieldTable";
import { reportToJson, reportToMarkdown } from "@/lib/report/exportReport";
import type { ConversionReport, ValidationReport } from "@/lib/report/types";
import { ReportToolbar } from "./ReportToolbar";
import { SummaryChips } from "./SummaryChips";

/**
 * The Conversion Report panel — the design-critical surface (MASTER_SPEC Part 7 §4.3; outcome-first
 * since UI redesign S3, D245; a table since pipeline bench S3, D307).
 *
 * The panel owns the header, the always-present summary band, the toolbar (grouping toggle, filter
 * chips, export/share) and the j/k row navigation. The rows themselves render through the bench's
 * {@link FieldTable} in outcome mode: Field (mono path, plain label) · Outcome · Detail (verbatim) ·
 * Residual (the validation measurement for that field, when one exists). One table now serves the
 * pre-flight prediction (stage 3) and the binding outcome (stage 5), so the two read alike.
 *
 * Invariants that survive the redesign (and are asserted by the no-loss invariant test):
 *  - **Row completeness.** Every model entry is exactly one row (`outcomeRows`); repeated warning
 *    codes and repeated removed categories get a sub-header row, never a hidden row.
 *  - **Reason verbatim.** A Lost row shows its `reason` exactly as the engine wrote it.
 *  - **Supplied + Assumptions adjacent, in the shared ◆ violet**; a repair keeps the ⟳ mark (D257).
 *  - **Plain language, code beside it** — the canonical path in mono, the label from `lib/mapping.ts`.
 *  - **Empty sections are omitted, but the {@link SummaryChips} carry the zero accounting**
 *    ("✓ 0 fields removed"), so omission is never a silent blank.
 *
 * A refusal still renders as a completed, honest report (status `refused`), not an error.
 */
export function ConversionReportPanel({
  report,
  permalink,
  validation,
}: {
  report: ConversionReport;
  /** The durable permalink for Copy-link; absent on surfaces without one (the live job view). */
  permalink?: string;
  /** The conversion's Validation Report, when it ran: its residuals fill the Residual column. */
  validation?: ValidationReport | null;
}) {
  const [mode, setMode] = useState<GroupingMode>(() => loadGroupingMode());
  const [filter, setFilter] = useState<ReportFilter>("all");
  const contentRef = useRef<HTMLDivElement>(null);

  // The normalized view model — one row per model entry (the no-loss invariant's home).
  const rows = useMemo(() => outcomeRows(report), [report]);
  const counts = useMemo(() => countByFilter(rows), [rows]);

  // Report-row keyboard nav (S4, design spec §6): `j` / `k` move focus between rows when focus is
  // already inside the panel (the same vocabulary as the / filter shortcut). Rows are reachable but
  // not in the Tab order (Row.tsx renders tabIndex -1 + data-report-row).
  function onRowNav(e: React.KeyboardEvent) {
    if (e.key !== "j" && e.key !== "k") return;
    if (!contentRef.current) return;
    const rowsEl = Array.from(contentRef.current.querySelectorAll<HTMLElement>("[data-report-row]"));
    if (rowsEl.length === 0) return;
    e.preventDefault();
    const current = document.activeElement as HTMLElement | null;
    const idx = current && rowsEl.includes(current) ? rowsEl.indexOf(current) : -1;
    const next = e.key === "j" ? (idx + 1) % rowsEl.length : (idx - 1 + rowsEl.length) % rowsEl.length;
    if (e.key === "j" && idx === -1) {
      // No active row yet: j drops onto the first row.
      rowsEl[0].focus();
    } else {
      rowsEl[next].focus();
    }
  }

  function changeMode(next: GroupingMode) {
    setMode(next);
    saveGroupingMode(next);
  }

  const source = report.source;
  const target = report.target;

  return (
    <div
      ref={contentRef}
      onKeyDown={onRowNav}
      className="space-y-4 rounded-lg border border-line p-4 focus-within:ring-1 focus-within:ring-accent"
    >
      <header className="space-y-3">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-strong">Conversion report</h2>
          <p className="text-sm text-muted">
            <span className="font-medium text-strong">{source.filename}</span>{" "}
            <span className="text-faint">({source.format_id})</span>
            <span aria-hidden="true"> → </span>
            <span className="font-medium text-strong">{target.filename}</span>{" "}
            <span className="text-faint">({target.format_id})</span>
            <span className="ml-2 rounded bg-well px-1.5 py-0.5 text-xs text-muted">
              {report.mode}
            </span>
          </p>
        </div>
        {/* The summary band: the count chips elevated to a distinct at-a-glance overview (S4). */}
        <div
          data-testid="report-summary-band"
          className="rounded-md border border-line bg-well px-3 py-2.5"
        >
          <SummaryChips report={report} />
        </div>
        {/* The S3 toolbar: grouping toggle, filter chips, export/share. */}
        <ReportToolbar
          mode={mode}
          onModeChange={changeMode}
          filter={filter}
          onFilterChange={setFilter}
          counts={counts}
          onCopyJson={() => reportToJson(report)}
          onCopyMarkdown={() => reportToMarkdown(report)}
          permalink={permalink}
        />
      </header>

      <FieldTable
        mode="outcome"
        report={report}
        rows={rows}
        validation={validation}
        order={mode}
        filter={filter}
      />
    </div>
  );
}
