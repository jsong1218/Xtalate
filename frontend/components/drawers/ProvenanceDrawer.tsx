"use client";

import { useQuery } from "@tanstack/react-query";
import { ErrorEnvelope } from "@/components/ErrorEnvelope";
import { Provenance, shortHash } from "@/components/Provenance";
import { conversionQuery } from "@/lib/api/queries";
import { toErrorEnvelope, useInspection } from "@/lib/api/useInspection";
import { labelForPath } from "@/lib/mapping";
import type { ConversionRecord, DiscoveryReport, FieldPresenceEntry } from "@/lib/report/types";

/**
 * The Provenance drawer (pipeline bench S4; redesign §7): where a file or a conversion came from.
 *
 * On a report route it shows the record's citable provenance and every Assumption in its own
 * sentence. Otherwise it shows what the Discovery Report knows of the upload: the file's identity,
 * how its format was recognized, the schema it was read into, and which `provenance.*` fields the
 * file carries. It renders reports as they are and computes nothing (Part 1 §2).
 */

function Field({ label, children, title }: { label: string; children: React.ReactNode; title?: string }) {
  return (
    <div className="space-y-0.5">
      <dt className="text-xs uppercase tracking-wide text-faint">{label}</dt>
      <dd className="text-sm text-strong" title={title}>
        {children}
      </dd>
    </div>
  );
}

const STATUS_TEXT: Record<FieldPresenceEntry["status"], string> = {
  present: "Present",
  absent: "Absent",
  mixed: "In some frames",
};

function ConversionProvenance({ conversionId }: { conversionId: string }) {
  const query = useQuery(conversionQuery(conversionId));
  if (query.isError) {
    return <ErrorEnvelope envelope={toErrorEnvelope(query.error, "NETWORK_ERROR", "Could not load this conversion.")} />;
  }
  const record = query.data as ConversionRecord | undefined;
  if (!record) {
    return (
      <p role="status" className="text-sm text-muted">
        Loading the provenance…
      </p>
    );
  }
  const assumptions = record.conversion_report.assumptions;
  return (
    <div className="space-y-4">
      <Provenance record={record} dense />
      <section aria-label="Assumptions" className="space-y-2">
        <h3 className="text-sm font-semibold text-strong">Assumptions</h3>
        {assumptions.length === 0 ? (
          <p className="text-sm text-body">None. The conversion supplied nothing the source lacked.</p>
        ) : (
          <ul className="space-y-2 text-sm text-body">
            {assumptions.map((assumption) => (
              <li key={assumption.id} className="flex gap-2">
                <span className="shrink-0 font-mono text-xs text-faint">{assumption.id}</span>
                <span>{assumption.description}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function FileProvenance({ report }: { report: DiscoveryReport }) {
  const { file, format } = report;
  const candidates = (format.sniff_evidence ?? []).filter((c) => c.format_id !== format.format_id);
  const rows = report.fields.filter((entry) => entry.path.startsWith("provenance."));
  return (
    <div className="space-y-4">
      <dl data-testid="file-provenance" className="grid grid-cols-1 gap-y-3">
        <Field label="File">
          <span className="block break-all">{file.filename}</span>
        </Field>
        <Field label="Size">{`${file.size_bytes.toLocaleString("en-US")} bytes`}</Field>
        <Field label="sha256" title={file.sha256}>
          <span className="block break-all font-mono text-xs">{shortHash(file.sha256)}…</span>
        </Field>
        <Field label="Format">
          {format.format_name} <span className="font-mono text-xs text-muted">({format.format_id})</span>
        </Field>
        <Field label="Recognized">
          {format.overridden
            ? "Chosen by you, overriding detection"
            : `Detected with ${Math.round(format.confidence * 100)}% confidence${format.ambiguous ? ", ambiguous" : ""}`}
        </Field>
        {candidates.length > 0 ? (
          <Field label="Other candidates">
            {candidates.map((c) => `${c.format_id} (${Math.round(c.confidence * 100)}%)`).join(", ")}
          </Field>
        ) : null}
        <Field label="Canonical schema">
          <span className="font-mono text-xs">{report.schema_version}</span>
        </Field>
      </dl>
      <section aria-label="Provenance fields in the file" className="space-y-2">
        <h3 className="text-sm font-semibold text-strong">In the file</h3>
        {rows.length === 0 ? (
          <p className="text-sm text-body">The Discovery Report lists no provenance fields for this file.</p>
        ) : (
          <ul className="space-y-1 text-sm text-body">
            {rows.map((entry) => (
              <li key={entry.path} className="flex justify-between gap-3">
                <span>{labelForPath(entry.path).label}</span>
                <span className={entry.status === "absent" ? "text-faint" : "text-strong"}>
                  {STATUS_TEXT[entry.status]}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export function ProvenanceDrawer({ fileId, conversionId }: { fileId: string; conversionId: string | null }) {
  const inspection = useInspection(fileId);
  if (conversionId) return <ConversionProvenance conversionId={conversionId} />;
  if (inspection.status === "error") return <ErrorEnvelope envelope={inspection.error} />;
  if (inspection.status === "loading") {
    return (
      <p role="status" className="text-sm text-muted">
        Reading the file&apos;s provenance…
      </p>
    );
  }
  return <FileProvenance report={inspection.report} />;
}
