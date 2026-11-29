"use client";

import { useState } from "react";
import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { ErrorEnvelope } from "@/components/ErrorEnvelope";
import { Button } from "@/components/ui/Button";
import { downloadOutput, saveBlob } from "@/lib/api/download";
import { cancelJob, isTerminalJobState, jobQuery, limitsQuery, queryKeys, type JobEnvelope } from "@/lib/api/queries";
import { toErrorEnvelope } from "@/lib/api/useInspection";
import { findBatch } from "@/lib/batch/remembered";
import { batchCsv, batchRows, zipEntryName, zipExclusion, type BatchRow } from "@/lib/batch/rows";
import { batchTallyLine } from "@/lib/batch/tally";
import type { ErrorEnvelope as ErrorEnvelopeModel } from "@/lib/report/types";
import { BatchResultsTable } from "./BatchResultsTable";

/**
 * The batch bench (`/b/[job_id]`; pipeline bench S5, D309; redesign §8). It reads only what the
 * service returns: the parent envelope (its children and, once complete, its tallies) and each
 * child's own envelope (live state, reports, download block), polled the same way the single-file
 * bench polls its job. Stage 3 is folded to the one request every file shared; stage 5 is the
 * per-file results table with the zip and CSV exports.
 *
 * The batch makes no choice for any file (P4): a child that needs a decision waits on its own
 * bench, which the Resolve link opens. The target name and posture come from this browser's own
 * record of the batch when it has one; the envelope does not carry them, so a batch opened from
 * another browser says so rather than inventing them.
 */
export function BatchBench({ jobId }: { jobId: string }) {
  const parent = useQuery(jobQuery(jobId));
  const limits = useQuery(limitsQuery());
  const remembered = findBatch(jobId);
  const children = parent.data?.children ?? [];
  const childQueries = useQueries({ queries: children.map((c) => jobQuery(c.job_id)) });
  const childJobs: Record<string, JobEnvelope | undefined> = {};
  children.forEach((c, i) => {
    childJobs[c.job_id] = childQueries[i]?.data;
  });

  if (parent.isError) {
    return (
      <ErrorEnvelope envelope={toErrorEnvelope(parent.error, "JOB_LOOKUP_FAILED", "Could not load this batch.")} />
    );
  }
  if (!parent.data) {
    return <p className="text-sm text-muted">Loading this batch…</p>;
  }
  const envelope = parent.data;
  const rows = batchRows(envelope, childJobs);
  const targetName = remembered?.target_format_name ?? null;
  const sequential = limits.data?.max_concurrent_jobs === 1;

  return (
    <div className="space-y-6" data-testid="batch-bench">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Batch conversion</h1>
        <p className="text-sm text-body">
          {rows.length} files{targetName ? ` to ${targetName}` : ""} · {batchTallyLine(envelope)}
        </p>
        <p className="max-w-2xl text-sm text-muted">
          The batch made no choice for any file. A file that needs a decision waits on its own bench.
        </p>
      </header>

      <ol className="border-t border-wb-hairline">
        <li className="flex flex-wrap items-baseline gap-3 border-b border-wb-hairline px-4 py-3" data-testid="batch-stage-target">
          <span className="w-4 font-mono text-xs tabular-nums text-faint">3</span>
          <h2 className="m-0 w-24 shrink-0 text-sm font-semibold text-strong">Target</h2>
          <span className="min-w-0 flex-1 text-sm text-body">
            {targetSummary(remembered?.target_format_name ?? null, remembered?.mode ?? null, rows.length)}
          </span>
        </li>
        <li className="space-y-4 border-b border-wb-hairline px-4 py-3" data-testid="batch-stage-report">
          <div className="flex items-baseline gap-3">
            <span className="w-4 font-mono text-xs tabular-nums text-faint">5</span>
            <h2 className="m-0 text-sm font-semibold text-strong">Report</h2>
          </div>
          <BatchResultsTable rows={rows} targetName={targetName} />
          <BatchActions jobId={jobId} envelope={envelope} rows={rows} />
        </li>
      </ol>

      {sequential ? (
        <p className="text-xs text-muted" data-testid="batch-sequential-note">
          This instance runs jobs one after another.
        </p>
      ) : null}
    </div>
  );
}

function targetSummary(name: string | null, mode: string | null, count: number): string {
  const head = name ?? "Target not recorded in this browser";
  return `${head} · ${mode ? `${mode} · ` : ""}profile default · no repairs · applied to ${count} files`;
}

function BatchActions({ jobId, envelope, rows }: { jobId: string; envelope: JobEnvelope; rows: BatchRow[] }) {
  const queryClient = useQueryClient();
  const [zipping, setZipping] = useState(false);
  const [zipNote, setZipNote] = useState<string | null>(null);
  const [error, setError] = useState<ErrorEnvelopeModel | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const eligible = rows.filter((r) => zipExclusion(r) === null);
  const excluded = rows.filter((r) => zipExclusion(r) !== null);
  const terminal = isTerminalJobState(envelope.state);

  async function zip() {
    setZipping(true);
    setError(null);
    setZipNote(null);
    const files: Record<string, Uint8Array> = {};
    for (const row of eligible) {
      const result = await downloadOutput(row.conversionId as string, {
        fallbackFilename: row.download?.filename ?? "output",
      });
      if (!result.ok) {
        setZipping(false);
        setError(toErrorEnvelope(result.error, "DOWNLOAD_FAILED", "A file in the batch could not be fetched."));
        return;
      }
      files[zipEntryName(row, result.filename)] = new Uint8Array(await result.blob.arrayBuffer());
    }
    const { zipSync } = await import("fflate");
    const archive = zipSync(files);
    saveBlob(new Blob([archive as BlobPart], { type: "application/zip" }), `batch-${jobId}.zip`);
    setZipping(false);
    setZipNote(`Saved ${eligible.length} ${eligible.length === 1 ? "file" : "files"} in one zip.`);
  }

  function csv() {
    saveBlob(new Blob([batchCsv(rows)], { type: "text/csv" }), `batch-${jobId}.csv`);
  }

  async function cancel() {
    setCancelling(true);
    setError(null);
    const result = await cancelJob(jobId);
    setCancelling(false);
    if (!result.ok) {
      setError(toErrorEnvelope(result.error, "CANCEL_FAILED", "Could not cancel this batch."));
    }
    await queryClient.invalidateQueries({ queryKey: queryKeys.job(jobId) });
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={() => void zip()} disabled={eligible.length === 0 || zipping}>
          {zipping ? "Building the zip…" : `Download ${eligible.length} ${eligible.length === 1 ? "output" : "outputs"} as a zip`}
        </Button>
        <Button variant="secondary" onClick={csv}>
          Export the summary as CSV
        </Button>
        {!terminal ? (
          <Button variant="ghost" onClick={() => void cancel()} disabled={cancelling}>
            {cancelling ? "Cancelling…" : "Cancel this batch"}
          </Button>
        ) : null}
      </div>
      {zipNote ? (
        <p role="status" className="text-sm text-body">
          {zipNote}
        </p>
      ) : null}
      {error ? <ErrorEnvelope envelope={error} /> : null}
      {excluded.length > 0 ? (
        <div className="text-sm text-muted" data-testid="batch-zip-excluded">
          <p>Not in the zip:</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-6">
            {excluded.map((r) => (
              <li key={r.childJobId}>
                {r.sourceFilename ?? `File ${r.index}`}: {zipExclusion(r)}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
