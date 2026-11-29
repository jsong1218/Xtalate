import type { ConversionRecord } from "@/lib/report/types";

/**
 * The record's outcome header (Part 7 §2.5; the editorial register of pipeline bench S3, D307).
 *
 * A quantitative headline that never celebrates a lossy conversion, a one-sentence lede built from
 * the report's own counts, and a key-value strip (source, target, mode, validation). On the bench
 * the page's `<h1>` is the filename, so the headline is an `<h2>` set in the serif at 24px; the
 * legacy standalone route keeps it as the page's `<h1>`.
 */

export function outcomeHeadline(record: ConversionRecord): string {
  const report = record.conversion_report;
  if (report.status === "refused") return "Refused — no file was written";

  const removed = report.removed.length;
  const assumptions = report.assumptions.length;
  const parts: string[] = [];
  if (removed > 0) parts.push(`${removed} field${removed === 1 ? "" : "s"} removed`);
  if (assumptions > 0) {
    parts.push(`${assumptions} assumption${assumptions === 1 ? "" : "s"} recorded`);
  }
  // Nothing lost and nothing assumed is the only case that may be stated plainly as complete.
  if (parts.length === 0) return "Converted — nothing was lost or assumed";
  return `Converted — ${parts.join(", ")}`;
}

/** The validation line beside the headline: what was *verified*, or plainly that nothing was. */
export function validationHeadline(record: ConversionRecord): string {
  const validation = record.validation_report;
  if (record.conversion_report.status === "refused") {
    return "No validation: nothing was written, so there was nothing to check.";
  }
  if (validation === null) return "Validation has not been recorded for this conversion.";
  const failed = validation.checks.filter((c) => c.status === "fail").length;
  const warned = validation.checks.filter((c) => c.status === "warn").length;
  const skipped = validation.checks.filter((c) => c.status === "skipped").length;
  const detail = [
    failed > 0 ? `${failed} failed` : null,
    warned > 0 ? `${warned} warned` : null,
    skipped > 0 ? `${skipped} skipped` : null,
  ]
    .filter(Boolean)
    .join(", ");
  const total = validation.checks.length;
  return detail
    ? `Validation ${validation.status}: ${total} checks — ${detail}.`
    : `Validation ${validation.status}: all ${total} checks passed.`;
}

function count(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** One sentence from the counts. It restates the report's numbers; it never adds a judgement. */
export function reportLede(record: ConversionRecord): string {
  const report = record.conversion_report;
  if (report.status === "refused") {
    return "The conversion was refused, so nothing was written; the report below says why.";
  }
  const kept = report.preserved.length;
  const removed = report.removed.length;
  const accounted = kept + removed;
  const clauses = [`${kept} carried to ${record.target.format_id}`];
  clauses.push(removed > 0 ? `${removed} could not be written` : "none was dropped");
  const lead = `Of the ${count(accounted, "field")} this conversion accounted for, ${clauses.join(" and ")}.`;
  const extra: string[] = [];
  if (report.supplied.length > 0) {
    extra.push(`${count(report.supplied.length, "value")} ${report.supplied.length === 1 ? "was" : "were"} supplied by a recorded choice`);
  }
  if (report.warnings.length > 0) extra.push(`${count(report.warnings.length, "warning")} raised`);
  if (extra.length === 0) return lead;
  const tail = extra.join("; ");
  return `${lead} ${tail.charAt(0).toUpperCase()}${tail.slice(1)}.`;
}

export function ReportHeadline({ record, level }: { record: ConversionRecord; level: 1 | 2 }) {
  const headline = outcomeHeadline(record);
  const validation = record.validation_report;
  return (
    <header className="space-y-3">
      {level === 1 ? (
        <h1 className="text-2xl font-semibold tracking-tight text-strong">{headline}</h1>
      ) : (
        <h2 className="font-serif text-2xl font-semibold leading-tight text-strong">{headline}</h2>
      )}
      <p className="max-w-prose text-body" data-testid="report-lede">
        {reportLede(record)}
      </p>
      <dl
        data-testid="report-keyvalues"
        className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-4"
      >
        <div className="min-w-0">
          <dt className="text-xs uppercase tracking-wide text-faint">Source</dt>
          <dd className="break-all text-strong">
            {record.source.filename ?? "source"}{" "}
            <span className="font-mono text-xs text-faint">{record.source.format_id}</span>
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-xs uppercase tracking-wide text-faint">Target</dt>
          <dd className="font-mono text-strong">{record.target.format_id}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-faint">Mode</dt>
          <dd className="text-strong">{record.conversion_report.mode}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-faint">Validation</dt>
          <dd className="text-strong">
            {validation ? validation.status.replace(/_/g, " ") : "not recorded"}
          </dd>
        </div>
      </dl>
      <p className="text-sm text-body">{validationHeadline(record)}</p>
    </header>
  );
}
