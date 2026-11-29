import type { LossKind } from "@/components/loss/icons";
import type { PreflightFate, PreflightItem, PreflightPreview } from "@/lib/preflight";
import { canonicalCategory, categoryLabel, groupByKey, type GroupingMode } from "./grouping";

/**
 * Rows for the bench's field table (pipeline bench S2, D306; redesign §5, D-B3).
 *
 * One table serves stage 3 (the pre-flight prediction) and, from S3, stage 5 (the binding
 * outcome). This module owns the rows and their order; `components/bench/FieldTable.tsx` renders
 * them. S2 builds the prediction rows from `lib/preflight.ts`'s set intersection; S3 moves the
 * report's no-loss invariant here from `buildReportRows`.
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
