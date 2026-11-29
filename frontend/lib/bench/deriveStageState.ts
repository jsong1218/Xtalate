import type { JobEnvelope } from "@/lib/api/queries";
import type { PreflightPreview } from "@/lib/preflight";
import type {
  Assumption,
  AwaitingRecoveryBlock,
  ConversionRecord,
  ConversionReport,
  DiscoveryReport,
} from "@/lib/report/types";

/**
 * The bench's five stages, derived (pipeline bench S2, D306; redesign §5).
 *
 * Every stage's status and one-line summary is a pure function of what the server has said about
 * this file: the Discovery Report, the pre-flight preview of the target the reader has picked, and
 * the conversion job. Nothing about progression lives in component state, so a reload, a shared
 * link or the back button rebuilds the same ledger. `?stage=` only chooses which row is expanded
 * (`lib/bench/urlState.ts`); it never moves the pipeline.
 *
 * The spec sketches the input as `{upload, discovery, preflight, job, conversion}`. The bench has
 * no separate upload record (the Discovery Report's `file` block is the upload's filename, size and
 * hash), and a single-file job's result already carries its Conversion Report, so the input here is
 * the three things that actually exist: discovery, preflight and job. The report route
 * (`/f/[file_id]/report/[cid]`, S3) adds the fourth, the durable conversion record: with one, the
 * bench opens on stage 5 whatever the job query says, because the record is the outcome.
 *
 * The summaries are honest in both directions. A refusal is a completed job whose report says
 * `refused`, so stage 5 opens on it; an expired pause is a refusal, never a default; a failed,
 * cancelled or unreachable job says so in its own words.
 */

export type StageId = 1 | 2 | 3 | 4 | 5;
export const STAGE_IDS: readonly StageId[] = [1, 2, 3, 4, 5];

export type StageStatus = "done" | "current" | "future" | "blocked";

/** The `--cb-*` meaning of a stage's summary, so colour and icon follow the outcome. */
export type StageTone = "preserve" | "assumption" | "removed" | "warning" | "neutral";

export interface StageSummary {
  id: StageId;
  status: StageStatus;
  title: string;
  summary: string;
  tone: StageTone;
}

export const STAGE_NAMES: Record<StageId, string> = {
  1: "Source",
  2: "Contents",
  3: "Target",
  4: "Decisions",
  5: "Report",
};

export type DiscoveryInput =
  | { status: "loading" }
  | { status: "error"; code: string }
  | { status: "ready"; report: DiscoveryReport };

export type JobInput =
  | { status: "none" }
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; job: JobEnvelope };

export type ConversionInput =
  | { status: "none" }
  | { status: "loading" }
  | { status: "error"; code: string }
  | { status: "ready"; record: ConversionRecord };

export interface StageInput {
  discovery: DiscoveryInput;
  preflight: PreflightPreview | null;
  job: JobInput;
  /** The durable record the report route names; absent (or `none`) on the bench's own URL. */
  conversion?: ConversionInput;
}

export interface BenchState {
  current: StageId;
  stages: StageSummary[];
}

function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

function percent(confidence: number): string {
  return `${Math.round(confidence * 100)}%`;
}

/** "Detected Extended XYZ (100% confidence)" — the sniffer's verdict, in its own words. */
export function detectedSummary(report: DiscoveryReport): string {
  const f = report.format;
  const qualifier = f.overridden
    ? "format set manually"
    : `${percent(f.confidence)} confidence${f.ambiguous ? ", ambiguous" : ""}`;
  return `Detected ${f.format_name} (${qualifier})`;
}

function contentsSummary(report: DiscoveryReport): { summary: string; tone: StageTone } {
  const present = report.fields.filter((f) => f.status !== "absent").length;
  const base = `${present} of ${report.fields.length} fields present`;
  const issues = report.issues?.length ?? 0;
  return issues > 0
    ? { summary: `${base} · ${plural(issues, "parse warning")}`, tone: "warning" }
    : { summary: base, tone: "neutral" };
}

function preflightSummary(preview: PreflightPreview): { summary: string; tone: StageTone } {
  const parts = [`${preview.carry.length} carry`, `${preview.drop.length} drop`];
  if (preview.recover.length > 0) parts.push(plural(preview.recover.length, "needs a decision", "need a decision"));
  const tone: StageTone =
    preview.recover.length > 0 ? "assumption" : preview.drop.length > 0 ? "removed" : "preserve";
  return { summary: `To ${preview.targetFormatName}: ${parts.join(", ")}`, tone };
}

/** The Conversion Report a single-file job carries, when it has one. */
export function jobReport(job: JobEnvelope): ConversionReport | null {
  const result = (job.result ?? null) as { conversion_report?: ConversionReport } | null;
  return result?.conversion_report ?? null;
}

/** "Converted: 12 kept, 1 removed, 1 assumed" or the refusal, from the report's own counts. */
export function reportSummary(report: ConversionReport): { summary: string; tone: StageTone } {
  if (report.status === "refused") {
    return { summary: "Refused: no file was written", tone: "removed" };
  }
  const assumed = report.assumptions.length + report.supplied.length;
  const parts = [`${report.preserved.length} kept`, `${report.removed.length} removed`];
  if (assumed > 0) parts.push(`${assumed} assumed`);
  if (report.warnings.length > 0) parts.push(plural(report.warnings.length, "warning"));
  const tone: StageTone =
    report.removed.length > 0 ? "removed" : assumed > 0 ? "assumption" : report.warnings.length > 0 ? "warning" : "preserve";
  return { summary: `Converted: ${parts.join(", ")}`, tone };
}

/**
 * The decisions a conversion recorded: its Assumptions, less the repairs. A repair is a change the
 * reader asked for in stage 3 (the ⟳ mark, D257), not a decision the conversion paused for, so it
 * is reported in stage 5 but never counted as a stage-4 decision.
 */
export function recordedDecisions(report: ConversionReport): Assumption[] {
  return report.assumptions.filter((a) => a.scenario !== "repair");
}

function decisionsSummary(report: ConversionReport | null): { summary: string; tone: StageTone } {
  const decided = report ? recordedDecisions(report).length : 0;
  return decided > 0
    ? { summary: `${plural(decided, "decision")} recorded`, tone: "assumption" }
    : { summary: "No decision needed", tone: "neutral" };
}

type Partial5 = Record<StageId, { summary: string; tone: StageTone; blocked?: boolean }>;

/**
 * Derive the bench's current stage and the five stage summaries. Stages before the current one
 * are done; the current one is current (or blocked, when it waits on the reader or could not be
 * read); the rest are future, still readable so the reader can see what is coming.
 */
export function deriveStageState(input: StageInput): BenchState {
  const rows: Partial5 = {
    1: { summary: "Inspecting this file…", tone: "neutral" },
    2: { summary: "Not read yet", tone: "neutral" },
    3: { summary: "Choose a target format", tone: "neutral" },
    4: { summary: "Nothing to decide yet", tone: "neutral" },
    5: { summary: "No report yet", tone: "neutral" },
  };
  let current: StageId = 1;

  const { discovery, preflight, job, conversion } = input;

  // The report route: the record is the outcome, so the bench opens on stage 5. The source is
  // summarized when it can still be read; an expired upload says so without blocking the record,
  // which outlives the bytes it was made from (Part 6 §4.4).
  if (conversion && conversion.status !== "none") {
    if (discovery.status === "ready") {
      rows[1] = { summary: detectedSummary(discovery.report), tone: "neutral" };
      rows[2] = contentsSummary(discovery.report);
    } else if (discovery.status === "error") {
      rows[1] = { summary: `The source could not be read (${discovery.code})`, tone: "removed" };
      rows[2] = { summary: "Not available", tone: "neutral" };
    }
    if (conversion.status === "loading") {
      rows[5] = { summary: "Loading this record…", tone: "neutral" };
      return finish(rows, 5);
    }
    if (conversion.status === "error") {
      rows[5] = { summary: `This record could not be loaded (${conversion.code})`, tone: "removed", blocked: true };
      return finish(rows, 5);
    }
    const record = conversion.record;
    rows[3] = { summary: `To ${record.target.format_id}`, tone: "neutral" };
    rows[4] = decisionsSummary(record.conversion_report);
    rows[5] = reportSummary(record.conversion_report);
    return finish(rows, 5);
  }

  if (discovery.status === "error") {
    rows[1] = { summary: `This file could not be read (${discovery.code})`, tone: "removed", blocked: true };
    return finish(rows, 1);
  }
  if (discovery.status === "loading") return finish(rows, 1);

  rows[1] = { summary: detectedSummary(discovery.report), tone: "neutral" };
  rows[2] = contentsSummary(discovery.report);
  current = 3;
  if (preflight) rows[3] = preflightSummary(preflight);

  if (job.status === "none") return finish(rows, current);

  // A job exists, so the target was chosen and the conversion submitted.
  rows[3] = preflight ? rows[3] : { summary: "Conversion submitted", tone: "neutral" };
  if (job.status === "loading") {
    rows[4] = { summary: "Loading this conversion…", tone: "neutral" };
    return finish(rows, 4);
  }
  if (job.status === "error") {
    rows[4] = { summary: "This conversion could not be reached", tone: "removed", blocked: true };
    return finish(rows, 4);
  }

  const envelope = job.job;
  const report = jobReport(envelope);
  if (report && !preflight) rows[3] = { summary: `To ${report.target.format_id}`, tone: "neutral" };

  switch (envelope.state) {
    case "queued":
    case "running":
      rows[4] = { summary: envelope.state === "queued" ? "Queued…" : "Converting…", tone: "neutral" };
      return finish(rows, 4);
    case "awaiting_recovery": {
      const block = envelope.awaiting_recovery as unknown as AwaitingRecoveryBlock | null | undefined;
      const n = block?.unresolved_scenarios?.length ?? 0;
      rows[4] = {
        summary: n > 0 ? `Waiting on ${plural(n, "decision")}` : "Waiting on a decision",
        tone: "assumption",
        blocked: true,
      };
      return finish(rows, 4);
    }
    case "completed": {
      rows[4] = decisionsSummary(report);
      rows[5] = report ? reportSummary(report) : { summary: "Completed", tone: "neutral" };
      return finish(rows, 5);
    }
    case "expired":
      rows[4] = { summary: "No recovery choice was made", tone: "removed" };
      rows[5] = { summary: "Refused: the decision window expired", tone: "removed" };
      return finish(rows, 5);
    case "cancelled":
      rows[4] = { summary: "Cancelled", tone: "neutral" };
      rows[5] = { summary: "Cancelled: no file was written", tone: "removed" };
      return finish(rows, 5);
    case "failed":
    default:
      rows[4] = { summary: "The conversion stopped", tone: "removed" };
      rows[5] = { summary: "Failed: no file was written", tone: "removed" };
      return finish(rows, 5);
  }
}

function finish(rows: Partial5, current: StageId): BenchState {
  const stages = STAGE_IDS.map((id): StageSummary => {
    const row = rows[id];
    const status: StageStatus =
      id < current ? "done" : id > current ? "future" : row.blocked ? "blocked" : "current";
    return { id, status, title: STAGE_NAMES[id], summary: row.summary, tone: row.tone };
  });
  return { current, stages };
}
