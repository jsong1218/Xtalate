"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ErrorEnvelope } from "@/components/ErrorEnvelope";
import { MODES } from "@/components/TargetPicker";
import { Button } from "@/components/ui/Button";
import { apiClient } from "@/lib/api/client";
import { toErrorEnvelope } from "@/lib/api/useInspection";
import { rememberBatch } from "@/lib/batch/remembered";
import { clearSelection } from "@/lib/batch/selection";
import type { FormatCapabilities } from "@/lib/capabilities/types";
import type { ErrorEnvelope as ErrorEnvelopeModel } from "@/lib/report/types";
import { SelectionPreflightTable } from "./SelectionPreflightTable";

/**
 * Stage 3 in batch mode (pipeline bench S5, D309; redesign §8). Two or more files ticked in the
 * Sources rail replace the single-file target stage: one target and one posture apply to every
 * selected file, the selection pre-flight table predicts each file's outcome, and Run submits one
 * `POST /v1/batch/convert`.
 *
 * Recovery stays per file: the batch allows a pause, so a file that needs a decision waits on its
 * own bench (P4) and the batch makes no choice for it. Repairs are a per-file request and are not
 * offered here; the batch runs without them, and stage 3 of the batch record says so.
 */
export function BatchTargetStage({
  fileIds,
  targets,
}: {
  fileIds: readonly string[];
  targets: FormatCapabilities[];
}) {
  const router = useRouter();
  const [targetId, setTargetId] = useState<string | null>(null);
  const [mode, setMode] = useState<"permissive" | "strict">("permissive");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<ErrorEnvelopeModel | null>(null);
  const target = targets.find((t) => t.format_id === targetId) ?? null;

  async function run() {
    if (!target) return;
    setSubmitting(true);
    setError(null);
    const { data, error: submitError } = await apiClient.POST("/v1/batch/convert", {
      body: {
        file_ids: [...fileIds],
        target_format_id: target.format_id,
        options: {
          mode,
          acknowledge_loss: false,
          acknowledge_parse_warnings: false,
          allow_recovery: true,
          tolerance_profile: "default",
          dry_run: false,
        },
      },
    });
    if (submitError || !data) {
      setSubmitting(false);
      setError(toErrorEnvelope(submitError, "BATCH_SUBMIT_FAILED", "Could not start the batch."));
      return;
    }
    rememberBatch({
      job_id: data.job_id,
      file_ids: [...fileIds],
      target_format_id: target.format_id,
      target_format_name: target.format_name,
      mode,
      created_at: new Date().toISOString(),
    });
    clearSelection();
    router.push(`/b/${data.job_id}`);
  }

  return (
    <div className="space-y-6" data-testid="batch-target-stage">
      <p className="text-sm text-body">
        Batch mode: {fileIds.length} files are selected in the Sources rail. One target and one posture
        apply to all of them; a file that needs a decision pauses on its own bench.
      </p>
      {error ? <ErrorEnvelope envelope={error} /> : null}
      <div>
        <h3 className="text-sm font-semibold text-strong">Convert all selected files to</h3>
        <ul className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4" role="list">
          {targets.map((t) => {
            const active = t.format_id === targetId;
            return (
              <li key={t.format_id}>
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTargetId(t.format_id)}
                  className={`w-full rounded-md border px-3 py-2 text-left text-sm ${
                    active
                      ? "border-line-strong bg-inverse text-inverse-fg"
                      : "border-line text-strong hover:border-line-strong"
                  }`}
                >
                  {t.format_name}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <SelectionPreflightTable fileIds={fileIds} target={target} />
      <fieldset>
        <legend className="text-sm font-semibold text-strong">If information would be lost</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {MODES.map((m) => (
            <label
              key={m.value}
              className={`flex cursor-pointer gap-2 rounded-md border px-3 py-2 ${
                mode === m.value ? "border-line-strong" : "border-line"
              }`}
            >
              <input
                type="radio"
                name="batch-conversion-mode"
                value={m.value}
                checked={mode === m.value}
                onChange={() => setMode(m.value)}
                className="mt-0.5"
              />
              <span>
                <span className="block text-sm font-medium text-strong">{m.title}</span>
                <span className="block text-sm text-muted">{m.caption}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={() => void run()} disabled={!target || submitting}>
          {submitting
            ? "Starting the batch…"
            : target
              ? `Convert ${fileIds.length} files to ${target.format_name}`
              : "Choose a target first"}
        </Button>
        <Button variant="ghost" onClick={clearSelection} disabled={submitting}>
          Clear the selection
        </Button>
      </div>
    </div>
  );
}
