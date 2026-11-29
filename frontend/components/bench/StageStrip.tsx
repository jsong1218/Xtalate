import type { StageId, StageStatus, StageSummary } from "@/lib/bench/deriveStageState";

/**
 * The stage strip (pipeline bench S2, D306; redesign §5): five segments, sticky at the top of the
 * bench, each a button that expands that stage. It shows the number and title only; the summaries
 * live in the ledger rows so each is announced once. The derived current stage carries
 * `aria-current="step"`, which does not move when the reader expands another row.
 */

const SEGMENT: Record<StageStatus, string> = {
  done: "border-t-cb-preserve text-body",
  current: "border-t-accent text-strong font-semibold",
  blocked: "border-t-cb-warning text-strong font-semibold",
  future: "border-t-wb-hairline text-faint",
};

export function StageStrip({
  stages,
  current,
  expanded,
  onSelect,
}: {
  stages: StageSummary[];
  current: StageId;
  expanded: StageId | null;
  onSelect: (id: StageId) => void;
}) {
  return (
    <nav aria-label="Pipeline stages" className="sticky top-0 z-10 bg-surface print:hidden">
      <ol className="grid grid-cols-5 gap-1">
        {stages.map((stage) => (
          <li key={stage.id}>
            <button
              type="button"
              onClick={() => onSelect(stage.id)}
              aria-current={stage.id === current ? "step" : undefined}
              aria-controls={`stage-${stage.id}`}
              data-expanded={expanded === stage.id ? "true" : undefined}
              className={`flex w-full items-baseline gap-2 border-t-2 px-2 py-2 text-left text-xs hover:bg-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset ${SEGMENT[stage.status]} ${expanded === stage.id ? "bg-wb-panel" : ""}`}
            >
              <span className="font-mono tabular-nums">{stage.id}</span>
              <span className="truncate">{stage.title}</span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
