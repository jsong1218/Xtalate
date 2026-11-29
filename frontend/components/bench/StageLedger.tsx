import type { ReactNode } from "react";
import type { StageId, StageSummary } from "@/lib/bench/deriveStageState";
import { Stage } from "./Stage";

/**
 * The ledger (pipeline bench S2, D306; redesign §5): an ordered list of the five stages, so
 * assistive technology announces each row as "3 of 5". Which row is open is decided by the caller
 * (the URL override, else the derived current stage); the ledger only renders it.
 */
export function StageLedger({
  stages,
  expanded,
  onToggle,
  renderBody,
}: {
  stages: StageSummary[];
  expanded: StageId | null;
  onToggle: (id: StageId) => void;
  renderBody: (id: StageId) => ReactNode;
}) {
  return (
    <ol aria-label="Conversion pipeline" className="border-t border-wb-hairline">
      {stages.map((stage) => (
        <Stage key={stage.id} stage={stage} open={expanded === stage.id} onToggle={() => onToggle(stage.id)}>
          {expanded === stage.id ? renderBody(stage.id) : null}
        </Stage>
      ))}
    </ol>
  );
}
