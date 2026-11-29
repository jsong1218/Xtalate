import { historyStatus, type HistoryItem } from "@/lib/history/status";

/**
 * The Sources rail's five stage marks (redesign §4): one per bench stage — Source, Contents,
 * Target, Decisions, Report — in the `--cb-*` meanings (done = preserve, awaiting a decision =
 * assumption, refused or failed = removed, not reached = hairline).
 *
 * The rail only knows what `GET /v1/history` and this browser's recents tell it, so the marks claim
 * no more than that. A file with a durable conversion record has been through every stage, and the
 * record's own status decides the fifth mark. A file the rail knows only from recents has been
 * uploaded, and nothing further is asserted, so stages 2–5 stay "not reached" rather than guessed.
 * An in-flight `awaiting_recovery` job is not a history row; the "awaiting" mark exists for the
 * bench (S2), which has the live job.
 *
 * Colour is never the only carrier: `label` is the row's text summary, rendered beside the marks.
 */
export type StageMark = "done" | "awaiting" | "failed" | "none";

export interface RailStageDots {
  marks: [StageMark, StageMark, StageMark, StageMark, StageMark];
  label: string;
}

export const STAGE_TITLES = ["Source", "Contents", "Target", "Decisions", "Report"] as const;

export function railStageDots(
  item: Pick<HistoryItem, "conversion_status" | "validation_status"> | undefined,
): RailStageDots {
  if (!item) return { marks: ["done", "none", "none", "none", "none"], label: "Uploaded" };
  const status = historyStatus(item);
  if (status.kind === "skipped") {
    return { marks: ["done", "none", "none", "none", "none"], label: status.label };
  }
  const last: StageMark = status.kind === "fail" ? "failed" : "done";
  return { marks: ["done", "done", "done", "done", last], label: status.label };
}

/** The newest history row per live `file_id` (history is newest-first, so the first one wins). */
export function newestByFile(items: readonly HistoryItem[]): Map<string, HistoryItem> {
  const byFile = new Map<string, HistoryItem>();
  for (const item of items) {
    if (typeof item.file_id === "string" && !byFile.has(item.file_id)) {
      byFile.set(item.file_id, item);
    }
  }
  return byFile;
}
