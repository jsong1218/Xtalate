import type { JobEnvelope } from "@/lib/api/queries";
import type { BatchConvertResult } from "@/lib/report/types";

/**
 * The one-line tally a batch parent shows in the rail and in history (pipeline bench S5, D309).
 * A completed batch reads the service's own tallies verbatim; a batch still in flight counts its
 * children's states, which the envelope already carries. Nothing is recomputed from reports.
 */
export function batchTallyLine(envelope: JobEnvelope): string {
  const result = (envelope.result ?? null) as BatchConvertResult | null;
  if (envelope.state === "completed" && result?.tallies) {
    const t = result.tallies;
    const parts = [`${t.converted} converted`];
    if (t.refused > 0) parts.push(`${t.refused} refused`);
    if (t.failed > 0) parts.push(`${t.failed} failed`);
    return `${parts.join(" · ")} of ${t.total}`;
  }
  const children = envelope.children ?? [];
  if (envelope.state === "cancelled") return "Cancelled";
  if (envelope.state === "failed") return "Failed";
  const waiting = children.filter((c) => c.state === "awaiting_recovery").length;
  const ended = children.filter((c) => ["completed", "failed", "cancelled", "expired"].includes(c.state)).length;
  const parts = [`${ended} of ${children.length} finished`];
  if (waiting > 0) parts.push(`${waiting} waiting on a decision`);
  return parts.join(" · ");
}
