import type { LossKind } from "@/components/loss/icons";
import type { PreflightFate, PreflightItem, PreflightPreview } from "@/lib/preflight";
import {
  buildReportRows,
  canonicalCategory,
  categoryLabel,
  filterRows,
  groupByKey,
  groupRowsByCategory,
  groupRowsByOutcome,
  type GroupingMode,
  type Outcome,
  type ReportFilter,
  type ReportRow,
} from "./grouping";
import type { CheckResult, ConversionReport, ValidationReport } from "./types";

/**
 * Rows for the bench's field table (pipeline bench S2, D306; redesign §5, D-B3).
 *
 * One table serves stage 3 (the pre-flight prediction) and, from S3, stage 5 (the binding
 * outcome). This module owns the rows and their order; `components/bench/FieldTable.tsx` renders
 * them. S2 builds the prediction rows from `lib/preflight.ts`'s set intersection; S3 adds the
 * outcome rows, which are the report's view-model rows (`buildReportRows`, one per model entry)
 * joined to the validation residuals. `outcomeRows` is the table's single entry point, so the
 * no-loss invariant (every model entry is exactly one row, nothing filtered, nothing reordered
 * within its array) is asserted here, against the table's own input.
 *
 * Ordering follows D-R3: outcome-first by default (what needs a decision, then what is dropped,
 * then what carries), with a category grouping one toggle away. The toggle shares the report's
 * persisted grouping choice (`xtalate-report-grouping`), so a reader who prefers categories gets
 * them on both stages.
 */

export interface PredictionRow {
  /** Stable React key: the canonical path, else the scenario code. */
  id: string;
  /** Canonical path, or `null` for a pathless scenario such as `frame_selection`. */
  path: string | null;
  /** Plain-language label from `lib/mapping.ts`. */
  label: string;
  fate: PreflightFate;
  /** The PARTIAL caveat, the drop reason, or the recovery explanation, verbatim. */
  detail: string | null;
  scenario?: string;
  /** Schema category (`atoms`, `cell`, …) for the category grouping. */
  category: string;
}

/** Outcome-first: what needs a decision, then what is dropped, then what carries. */
export const FATE_ORDER: readonly PreflightFate[] = ["recover", "drop", "carry"];

export const FATE_LABELS: Record<PreflightFate, string> = {
  recover: "Needs a decision",
  drop: "Will drop",
  carry: "Will carry",
};

export const FATE_KIND: Record<PreflightFate, LossKind> = {
  recover: "assumption",
  drop: "removed",
  carry: "preserved",
};

/** Pathless scenarios group under the trajectory, which is what `frame_selection` trims. */
const PATHLESS_CATEGORY = "trajectory";

function toRow(item: PreflightItem): PredictionRow {
  return {
    id: item.path ?? item.scenario ?? item.label,
    path: item.path,
    label: item.label,
    fate: item.fate,
    detail: item.detail,
    scenario: item.scenario,
    category: item.path ? canonicalCategory(item.path) : PATHLESS_CATEGORY,
  };
}

/**
 * Every item the preview names, once, in outcome-first order. The preview lists only fields the
 * source has (plus the target's required ones it lacks), so nothing is folded away here: an
 * absent-in-source fold belongs to the outcome table.
 */
export function predictionRows(preview: PreflightPreview): PredictionRow[] {
  return [...preview.recover, ...preview.drop, ...preview.carry].map(toRow);
}

export interface RowGroup<R> {
  key: string;
  heading: string;
  rows: R[];
}

/** Group prediction rows by fate (outcome-first) or by schema category. Empty groups are kept in
 *  outcome mode so "nothing would be dropped" is said, not implied by a missing section. */
export function groupPredictionRows(
  rows: readonly PredictionRow[],
  mode: GroupingMode,
): RowGroup<PredictionRow>[] {
  if (mode === "category") {
    return groupByKey(rows, (r) => r.category).map((g) => ({
      key: g.key,
      heading: categoryLabel(g.key),
      rows: g.items,
    }));
  }
  return FATE_ORDER.map((fate) => ({
    key: fate,
    heading: FATE_LABELS[fate],
    rows: rows.filter((r) => r.fate === fate),
  }));
}

// --- Outcome mode (pipeline bench S3, D307) ------------------------------------------------------

/** The outcome tag text per row outcome, in the report's own vocabulary. */
export const OUTCOME_TAG: Record<Outcome, string> = {
  assumed: "Assumed",
  lost: "Lost",
  warned: "Warned",
  kept: "Kept",
};

export const OUTCOME_KIND: Record<Outcome, LossKind> = {
  assumed: "assumption",
  lost: "removed",
  warned: "warning",
  kept: "preserved",
};

/** A measured residual, formatted for the Residual column, with the check that measured it. */
export interface Residual {
  checkId: string;
  status: CheckResult["status"];
  text: string;
}

/** Unit suffixes the engine uses in `measured` keys (`rmsd_ang`, `max_abs_ev_per_ang`, …). */
const UNIT_SUFFIXES: ReadonlyArray<[string, string]> = [
  ["_ev_per_ang", "eV/Å"],
  ["_ang_per_fs", "Å/fs"],
  ["_ang", "Å"],
  ["_ev", "eV"],
  ["_gpa", "GPa"],
  ["_deg", "°"],
  ["_amu", "u"],
];

/**
 * Counts are context, not residuals: `frames_compared`, `expected`/`found` atom counts, the absence
 * check's `removed_paths_checked`/`violations`, species `mismatches`. They stay in the Validation
 * Report panel; the Residual column shows only measured magnitudes (an RMSD, a max deviation).
 */
const NON_RESIDUAL = /(^n_|_count$|^count|frames|compared|^atoms|^expected$|^found$|_checked$|violations|mismatches)/;

function formatMeasured(key: string, value: number): string {
  const suffix = UNIT_SUFFIXES.find(([s]) => key.endsWith(s));
  const name = suffix ? key.slice(0, -suffix[0].length) : key;
  const magnitude = Math.abs(value);
  const num =
    value === 0 ? "0" : magnitude >= 1e-3 && magnitude < 1e4 ? String(Number(value.toPrecision(4))) : value.toExponential(2);
  return `${name.replace(/_/g, " ")} ${num}${suffix ? ` ${suffix[1]}` : ""}`;
}

/**
 * The residuals the Validation Report measured for one canonical path: every check that names the
 * path and was not skipped, its numeric `measured` entries formatted with their unit. The values
 * are the engine's; this only chooses which ones a row shows. The full measurement table stays in
 * the Validation Report panel, one disclosure away.
 */
export function residualsFor(path: string | null, validation: ValidationReport | null | undefined): Residual[] {
  if (!path || !validation) return [];
  const out: Residual[] = [];
  for (const check of validation.checks) {
    if (check.status === "skipped" || !check.paths.includes(path)) continue;
    const parts = Object.entries(check.measured)
      .filter(([k, v]) => typeof v === "number" && Number.isFinite(v) && !NON_RESIDUAL.test(k))
      .map(([k, v]) => formatMeasured(k, v as number));
    if (parts.length > 0) out.push({ checkId: check.check_id, status: check.status, text: parts.join("; ") });
  }
  return out;
}

/** The outcome table's rows: one per report entry (the no-loss invariant's home). */
export function outcomeRows(report: ConversionReport): ReportRow[] {
  return buildReportRows(report);
}

/**
 * Group the outcome rows for the table: by outcome (Assumed, Lost, Warned, Kept; empty groups
 * omitted, the summary chips carry the zeros) or by schema category. The filter narrows the
 * visible rows first; it never touches the model.
 */
export function groupOutcomeRows(
  rows: readonly ReportRow[],
  mode: GroupingMode,
  filter: ReportFilter,
): RowGroup<ReportRow>[] {
  const visible = filterRows(rows, filter);
  const sections = mode === "category" ? groupRowsByCategory(visible) : groupRowsByOutcome(visible);
  return sections.map((s) => ({ key: s.key, heading: s.label, rows: s.rows }));
}
