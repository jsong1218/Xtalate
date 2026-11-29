"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { BatchTargetStage } from "@/components/batch/BatchTargetStage";
import { ErrorEnvelope } from "@/components/ErrorEnvelope";
import type { RepairDraft } from "@/components/repair/RepairPicker";
import { ConversionJob, RecordedDecisions } from "@/components/workspace/ConversionJob";
import { ConversionRecord } from "@/components/workspace/ConversionRecord";
import { apiClient } from "@/lib/api/client";
import { useBatchSelection } from "@/lib/batch/selection";
import { capabilitiesQuery, conversionQuery, jobQuery } from "@/lib/api/queries";
import { toErrorEnvelope, useInspection } from "@/lib/api/useInspection";
import {
  deriveStageState,
  type ConversionInput,
  type DiscoveryInput,
  type JobInput,
  type StageId,
} from "@/lib/bench/deriveStageState";
import { benchHref, expandedStage, useBenchUrl } from "@/lib/bench/urlState";
import { writableTargets, type CapabilitiesMap } from "@/lib/capabilities/types";
import { armCompletionSignal } from "@/lib/notify/completionSignal";
import { useCompletionSignal } from "@/lib/notify/useCompletionSignal";
import { buildPreflightPreview } from "@/lib/preflight";
import { pushRecent } from "@/lib/prefs/recents";
import { useShortcut } from "@/lib/shortcuts";
import type { ConversionRecord as ConversionRecordModel, ErrorEnvelope as ErrorEnvelopeModel } from "@/lib/report/types";
import { ContentsStage } from "./ContentsStage";
import { SourceStage } from "./SourceStage";
import { stageDomId } from "./Stage";
import { StageLedger } from "./StageLedger";
import { StageStrip } from "./StageStrip";
import { TargetStage, type Selection } from "./TargetStage";

/**
 * The pipeline bench for one file (pipeline bench S2, D306; redesign §5): the strip, then the
 * five-stage ledger, on `/f/[file_id]`.
 *
 * The bench owns the data hooks (the inspection, the capabilities, the job named by `?job=`) and
 * derives every stage's status from them (`deriveStageState`). The only local state is what the
 * reader is still choosing before a conversion exists: a format override, the target selection and
 * the repair cards. `?stage=` picks the expanded row; it never moves the pipeline.
 *
 * Submitting a conversion pushes `?job=` (a real navigation, so Back returns to the choice), which
 * clears any `stage` override and lets the derived current stage open. Stage 4 shows the job's
 * decisions (the recovery cards while it is paused, the recorded choices once it has ended) and
 * stage 5 its report (S3, D307). The report route (`/f/[file_id]/report/[cid]`) mounts the same
 * bench with a `conversionId`: the durable record then drives stages 3 to 5, and stage 5 is the
 * record itself, on the paper surface.
 */
export function PipelineBench({ fileId, conversionId }: { fileId: string; conversionId?: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const url = useBenchUrl();

  const [override, setOverride] = useState<string | undefined>(undefined);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [repairs, setRepairs] = useState<RepairDraft[]>([]);
  const [submitError, setSubmitError] = useState<ErrorEnvelopeModel | null>(null);

  const inspection = useInspection(fileId, override);
  // Two or more files ticked in the Sources rail switch stage 3 into batch mode (S5, D309).
  const batchIds = useBatchSelection();
  const batchMode = batchIds.length >= 2 && !conversionId;
  const capabilities = useQuery(capabilitiesQuery());
  const targets = useMemo(
    () => (capabilities.data ? writableTargets(capabilities.data as CapabilitiesMap) : []),
    [capabilities.data],
  );
  const job = useQuery({ ...jobQuery(url.job ?? ""), enabled: url.job !== null && !conversionId });
  const conversion = useQuery({ ...conversionQuery(conversionId ?? ""), enabled: Boolean(conversionId) });
  const record = conversion.data as ConversionRecordModel | undefined;
  // The chime belongs to the bench, which outlives the stage rows: a job finishing while stage 4 or
  // 5 is collapsed still signals (v1.1 M39-S4, C1). Embedded ConversionJob bodies never fire it.
  useCompletionSignal(job.data?.state, url.job ?? "");

  const report = inspection.status === "ready" ? inspection.report : null;
  const selectedTarget = selection ? targets.find((t) => t.format_id === selection.target) ?? null : null;
  const preflight = useMemo(
    () => (report && selectedTarget ? buildPreflightPreview(report, selectedTarget) : null),
    [report, selectedTarget],
  );

  const discoveryInput: DiscoveryInput =
    inspection.status === "ready"
      ? { status: "ready", report: inspection.report }
      : inspection.status === "error"
        ? { status: "error", code: inspection.error.error.code }
        : { status: "loading" };
  const jobInput: JobInput =
    url.job === null
      ? { status: "none" }
      : job.data
        ? { status: "ready", job: job.data }
        : job.isError
          ? { status: "error" }
          : { status: "loading" };
  const conversionInput: ConversionInput = !conversionId
    ? { status: "none" }
    : record
      ? { status: "ready", record }
      : conversion.isError
        ? { status: "error", code: toErrorEnvelope(conversion.error, "NETWORK_ERROR", "").error.code }
        : { status: "loading" };
  const bench = deriveStageState({ discovery: discoveryInput, preflight, job: jobInput, conversion: conversionInput });
  const expanded = expandedStage(url.stage, bench.current);

  // Record this file as a recent (UI redesign S4, D246): the recents strip and the command palette
  // read the same list. Keyed by file so a re-render never duplicates the entry.
  const pushedFor = useRef<string | null>(null);
  useEffect(() => {
    if (!report || pushedFor.current === fileId) return;
    pushedFor.current = fileId;
    pushRecent({
      key: fileId,
      href: `/f/${fileId}`,
      filename: report.file.filename ?? fileId,
      format_id: report.format.format_id,
      last_seen_at: new Date().toISOString(),
    });
  }, [report, fileId]);

  const { setStage } = url;
  const toggle = useCallback(
    (id: StageId) => setStage(expanded === id ? 0 : id),
    [expanded, setStage],
  );
  const jumpTo = useCallback(
    (id: StageId) => {
      setStage(id);
      document.getElementById(stageDomId(id))?.scrollIntoView({ block: "start" });
    },
    [setStage],
  );
  // `1`–`5` expand that stage (redesign §10); the ledger is their one owner.
  useShortcut("stage-1", () => jumpTo(1));
  useShortcut("stage-2", () => jumpTo(2));
  useShortcut("stage-3", () => jumpTo(3));
  useShortcut("stage-4", () => jumpTo(4));
  useShortcut("stage-5", () => jumpTo(5));

  async function handleConvert(targetFormatId: string, mode: "permissive" | "strict") {
    setSubmitError(null);
    const { data, error } = await apiClient.POST("/v1/convert", {
      body: {
        file_id: fileId,
        target_format_id: targetFormatId,
        // A conversion that needs a decision pauses (awaiting_recovery) and stage 4 renders the
        // decision cards, rather than refusing outright. Pausing to ask is the explicit-recovery
        // path (P4): nothing is defaulted, and an unanswered pause still expires to a refusal.
        options: {
          mode,
          acknowledge_loss: false,
          acknowledge_parse_warnings: false,
          allow_recovery: true,
          tolerance_profile: "default",
          dry_run: false,
          // Additive (Part 6 §7): absent when no repair was requested, so a no-repair submit is
          // byte-identical to pre-v1.7.
          ...(repairs.length ? { repairs } : {}),
        },
      },
    });
    if (error || !data) {
      setSubmitError(toErrorEnvelope(error, "CONVERT_SUBMIT_FAILED", "Could not start the conversion."));
      return;
    }
    // Only a job the reader just launched may chime when it finishes (v1.1 M39-S4, C1).
    armCompletionSignal(data.job_id);
    router.push(benchHref(fileId, { job: data.job_id, drawer: searchParams.get("drawer") }));
  }

  function renderBody(id: StageId) {
    if (id === 1) {
      if (inspection.status === "error") {
        return (
          <div className="space-y-4">
            <ErrorEnvelope envelope={inspection.error} />
            <Link href="/" className="text-sm text-muted underline">
              Upload a different file
            </Link>
          </div>
        );
      }
      if (!report) {
        return (
          <p className="text-sm text-muted" role="status">
            Reading the file and identifying its format.
          </p>
        );
      }
      return <SourceStage report={report} override={override} onOverride={setOverride} />;
    }
    // On the report route stages 4 and 5 read from the durable record, not the upload: a record
    // whose upload has expired still opens in full (reports outlive bytes, Part 6 §4.4).
    if (conversionId && (id === 4 || id === 5)) {
      if (id === 4) {
        return record ? (
          <RecordedDecisions report={record.conversion_report} state="completed" />
        ) : (
          <p className="text-sm text-muted" role="status">
            Loading the decisions this conversion recorded.
          </p>
        );
      }
      return <ConversionRecord conversionId={conversionId} fileId={fileId} inWorkspace />;
    }
    if (!report) {
      return <p className="text-sm text-muted">This stage opens once the file has been read.</p>;
    }
    if (id === 2) return <ContentsStage report={report} />;
    if (id === 3 && batchMode) {
      return capabilities.isError ? (
        <ErrorEnvelope
          envelope={toErrorEnvelope(capabilities.error, "CAPABILITIES_UNAVAILABLE", "Could not load the target formats.")}
        />
      ) : (
        <BatchTargetStage fileIds={batchIds} targets={targets} />
      );
    }
    if (id === 3) {
      return (
        <div className="space-y-4">
          {capabilities.isError ? (
            <ErrorEnvelope
              envelope={toErrorEnvelope(capabilities.error, "CAPABILITIES_UNAVAILABLE", "Could not load the target formats.")}
            />
          ) : null}
          <TargetStage
            discovery={report}
            targets={targets}
            repairs={repairs}
            onRepairs={setRepairs}
            selection={selection}
            onSelection={setSelection}
            onConvert={handleConvert}
            submitError={submitError}
          />
        </div>
      );
    }
    if (url.job === null) {
      return (
        <p className="text-sm text-muted">
          {id === 4
            ? "Nothing to decide yet. Choose a target in stage 3; if the conversion needs a decision, it pauses here."
            : "No report yet. When a conversion finishes, its report opens here."}
        </p>
      );
    }
    return <ConversionJob jobId={url.job} fileId={fileId} embedded part={id === 4 ? "decisions" : "report"} />;
  }

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="break-all text-xl font-semibold tracking-tight">
          {report?.file.filename ?? record?.conversion_report.source.filename ?? "This file"}
        </h1>
      </header>
      <StageStrip stages={bench.stages} current={bench.current} expanded={expanded} onSelect={jumpTo} />
      <StageLedger stages={bench.stages} expanded={expanded} onToggle={toggle} renderBody={renderBody} />
    </div>
  );
}
