import { useMemo } from "react";
import { KeyValueStrip } from "@/components/ui/KeyValueStrip";
import type { DiscoveryReport } from "@/lib/report/types";

/**
 * Stage 1, Source (pipeline bench S2, D306; redesign §5): what was uploaded and how the sniffer read
 * it. The stage header already carries the sniffer's verdict, so the body gives the facts behind it
 * (format, confidence, frames, atoms, species, size, hash) and the existing format override for a
 * sniff the reader disagrees with. Overriding re-inspects the file under the chosen parser; the
 * Discovery Report then says the format was set manually, so the choice stays on the record.
 */
function percent(confidence: number): string {
  return `${Math.round(confidence * 100)}%`;
}

function bytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

export function SourceStage({
  report,
  override,
  onOverride,
}: {
  report: DiscoveryReport;
  override: string | undefined;
  onOverride: (formatId: string | undefined) => void;
}) {
  const detected = report.format.format_id;
  // The formats to offer for a manual override: the one in use plus every sniff candidate.
  const candidates = useMemo(() => {
    const ids = new Set<string>([detected]);
    for (const ev of report.format.sniff_evidence ?? []) ids.add(ev.format_id);
    if (override) ids.add(override);
    return [...ids];
  }, [detected, override, report.format.sniff_evidence]);

  const { frame_count, atom_count, species } = report.structure;
  return (
    <div className="space-y-4">
      <KeyValueStrip
        label="Source file"
        items={[
          { key: "Format", value: report.format.format_name },
          {
            key: "Confidence",
            value: report.format.overridden
              ? "set manually"
              : `${percent(report.format.confidence)}${report.format.ambiguous ? ", ambiguous" : ""}`,
          },
          { key: "Frames", value: frame_count, mono: true },
          { key: "Atoms", value: atom_count, mono: true },
          { key: "Species", value: species.join(", ") || "—" },
          { key: "Size", value: bytes(report.file.size_bytes), mono: true },
          { key: "sha256", value: `${report.file.sha256.slice(0, 12)}…`, mono: true },
        ]}
      />
      <details className="text-sm" open={report.format.ambiguous || undefined}>
        <summary className="cursor-pointer text-muted underline">Not the right format?</summary>
        <label className="mt-2 flex flex-wrap items-center gap-2">
          <span className="text-muted">Read this file as</span>
          <select
            value={override ?? detected}
            onChange={(e) => onOverride(e.target.value === detected ? undefined : e.target.value)}
            className="rounded-md border border-line bg-surface px-2 py-1"
          >
            {candidates.map((id) => (
              <option key={id} value={id}>
                {id}
              </option>
            ))}
          </select>
        </label>
      </details>
    </div>
  );
}
