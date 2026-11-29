import type { JobEnvelope } from "@/lib/api/queries";
import type { BatchChildEntry, ConversionReport, DownloadInfo, ValidationReport } from "@/lib/report/types";

/**
 * One row of the batch results table (pipeline bench S5, D309; redesign §8), derived from what the
 * service already returned: the child's own job envelope (live state, and once it has ended, its
 * `conversion_id`, reports and download block) and the parent's per-child entry (present only once
 * the parent completes). Counts are the report's own list lengths, never recomputed (the same
 * reading as stage 5's summary line); a value the service has not returned yet is `null`, and the
 * table renders it as a dash, not as zero (P3).
 */
export interface BatchRow {
  index: number;
  fileId: string;
  childJobId: string;
  /** The child job's state (live), or the parent's last word on it. */
  state: string;
  sourceFilename: string | null;
  sourceFormat: string | null;
  kept: number | null;
  dropped: number | null;
  assumed: number | null;
  validation: ValidationReport["status"] | null;
  /** The engine's outcome once the child has ended: converted, refused, or failed. */
  outcome: BatchChildEntry["status"] | null;
  /** The refusal's own message, or the failure's, verbatim. */
  reason: string | null;
  conversionId: string | null;
  download: DownloadInfo | null;
}

interface ChildResult {
  conversion_id?: string;
  conversion_report?: ConversionReport | null;
  validation_report?: ValidationReport | null;
  download?: DownloadInfo | null;
}

/**
 * Build the rows from the parent envelope and whatever child envelopes have loaded (keyed by child
 * job id). Manifest order is the parent's `children` order.
 */
export function batchRows(parent: JobEnvelope, childJobs: Record<string, JobEnvelope | undefined>): BatchRow[] {
  const children = parent.children ?? [];
  const entries = ((parent.result ?? null) as { entries?: BatchChildEntry[] } | null)?.entries ?? [];
  const entryByJob = new Map(entries.map((e) => [e.child_job_id, e]));
  return children.map((child, index) => {
    const job = childJobs[child.job_id];
    const entry = entryByJob.get(child.job_id);
    const result = ((job?.result ?? null) as ChildResult | null) ?? null;
    const report = result?.conversion_report ?? (entry?.conversion_report as ConversionReport | null | undefined) ?? null;
    const validation = (result?.validation_report ?? (entry?.validation_report as ValidationReport | null) ?? null)
      ?.status ?? null;
    const outcome: BatchRow["outcome"] =
      entry?.status ?? (report ? (report.status === "refused" ? "refused" : "converted") : job?.state === "failed" ? "failed" : null);
    const converted = report !== null && report.status !== "refused";
    const jobError = job?.state === "failed" ? (job.error as { message?: unknown } | null | undefined) : null;
    const reason =
      report?.refusal?.message ??
      entry?.error?.message ??
      (typeof jobError?.message === "string" ? jobError.message : null);
    return {
      index: index + 1,
      fileId: child.file_id ?? entry?.file_id ?? "",
      childJobId: child.job_id,
      state: job?.state ?? child.state,
      sourceFilename: report?.source.filename ?? null,
      sourceFormat: report?.source.format_id ?? null,
      kept: converted ? report.preserved.length : null,
      dropped: converted ? report.removed.length : null,
      assumed: converted ? report.assumptions.length + report.supplied.length : null,
      validation,
      outcome,
      reason,
      conversionId: result?.conversion_id ?? null,
      download: result?.download ?? null,
    };
  });
}

/** Why a row's output is not in the zip, or `null` when it is fetchable as it stands. */
export function zipExclusion(row: BatchRow): string | null {
  if (row.outcome === "refused") return "refused, so no file was written";
  if (row.outcome === "failed") return "failed, so no file was written";
  if (row.outcome !== "converted" || !row.conversionId) return "not finished";
  if (!row.download || !row.download.available) return "its output has expired";
  // An unverified output is taken only after its own acknowledgement, on its record (Part 5 §2).
  if (row.download.requires_ack) return "validation failed; download it from its record after acknowledging";
  return null;
}

/** The output's path inside the zip: one folder per row, so two outputs named alike never collide. */
export function zipEntryName(row: BatchRow, outputFilename: string): string {
  const folder = `${String(row.index).padStart(2, "0")}-${(row.sourceFilename ?? row.fileId).replace(/[\\/]/g, "_")}`;
  return `${folder}/${outputFilename.replace(/[\\/]/g, "_")}`;
}

const CSV_HEADER = [
  "file",
  "file_id",
  "source_format",
  "kept",
  "dropped",
  "assumed",
  "validation",
  "status",
  "reason",
  "conversion_id",
] as const;

function csvCell(value: string | number | null): string {
  if (value === null) return "";
  const text = String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** The summary CSV: one line per file, the same columns as the table plus the ids. */
export function batchCsv(rows: BatchRow[]): string {
  const lines = [CSV_HEADER.join(",")];
  for (const row of rows) {
    lines.push(
      [
        row.sourceFilename,
        row.fileId,
        row.sourceFormat,
        row.kept,
        row.dropped,
        row.assumed,
        row.validation,
        row.outcome ?? row.state,
        row.reason,
        row.conversionId,
      ]
        .map(csvCell)
        .join(","),
    );
  }
  return `${lines.join("\r\n")}\r\n`;
}
