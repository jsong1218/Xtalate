import { ErrorEnvelope } from "@/components/ErrorEnvelope";
import { PresetManager } from "@/components/presets/PresetManager";
import { RepairPicker, type RepairDraft } from "@/components/repair/RepairPicker";
import { TargetPicker } from "@/components/TargetPicker";
import type { FormatCapabilities } from "@/lib/capabilities/types";
import type { DiscoveryReport, ErrorEnvelope as ErrorEnvelopeModel } from "@/lib/report/types";

export type Selection = { target: string; mode: "permissive" | "strict" };

/**
 * Stage 3, Target and pre-flight (pipeline bench S2, D306; redesign §5): the reader picks a target,
 * sees the pre-flight field table (what would carry, drop or need a decision), and commits on the
 * explicit confirm step. The pre-conversion repair cards and saved presets sit with it, as they did
 * on the old Convert tab. Nothing here runs a conversion until the confirm step's final Convert.
 */
export function TargetStage({
  discovery,
  targets,
  repairs,
  onRepairs,
  selection,
  onSelection,
  onConvert,
  submitError,
}: {
  discovery: DiscoveryReport;
  targets: FormatCapabilities[];
  repairs: RepairDraft[];
  onRepairs: (next: RepairDraft[]) => void;
  selection: Selection | null;
  onSelection: (next: Selection) => void;
  onConvert: (target: string, mode: "permissive" | "strict") => Promise<void>;
  submitError: ErrorEnvelopeModel | null;
}) {
  return (
    <div className="space-y-6">
      {submitError ? <ErrorEnvelope envelope={submitError} /> : null}
      {/* User-requested transforms applied to the source before pre-flight, in the order added
          (M66-S3, D257); never demanded by pre-flight. */}
      <RepairPicker repairs={repairs} onChange={onRepairs} />
      {targets.length > 0 ? (
        <TargetPicker
          discovery={discovery}
          targets={targets}
          onConvert={onConvert}
          onSelection={onSelection}
          initialSelection={selection}
        />
      ) : (
        <p className="text-sm text-muted" role="status">
          Loading the target formats…
        </p>
      )}
      {/* Saved presets remember a target and posture; re-converting pauses for any file-specific
          recovery decision (P4) instead of silently defaulting it. */}
      <PresetManager
        currentSelection={selection}
        targetName={selection ? targets.find((t) => t.format_id === selection.target)?.format_name ?? null : null}
        onConvert={onConvert}
      />
    </div>
  );
}
