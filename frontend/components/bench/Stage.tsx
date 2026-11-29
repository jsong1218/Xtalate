import { Check, ChevronRight, Circle, CircleDot, PauseCircle } from "lucide-react";
import type { ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";
import type { StageStatus, StageSummary, StageTone } from "@/lib/bench/deriveStageState";

/**
 * One stage of the ledger (pipeline bench S2, D306; redesign §5): a disclosure whose header is
 * `<h2><button aria-expanded>` carrying the stage number, its title, the derived one-line summary
 * and a status mark. The body mounts only while the row is open.
 *
 * The three visual states follow the derived status, never a local flag: a done row is subdued, the
 * current row carries the accent hairline, a future row is marked by its open-circle icon (never by
 * opacity, which would sink its text below AA contrast) and stays focusable so a reader can see
 * what is coming. A blocked row (a paused decision, an unreadable file) is current with the
 * warning hairline instead, because the pipeline is waiting on the reader.
 */

const STATUS_MARK: Record<StageStatus, { icon: typeof Check; label: string; className: string }> = {
  done: { icon: Check, label: "Done", className: "text-cb-preserve" },
  current: { icon: CircleDot, label: "Current step", className: "text-accent-text" },
  future: { icon: Circle, label: "Not reached yet", className: "text-faint" },
  blocked: { icon: PauseCircle, label: "Waiting on you", className: "text-cb-warning" },
};

const TONE_TEXT: Record<StageTone, string> = {
  preserve: "text-body",
  assumption: "text-cb-assumption",
  removed: "text-cb-removed",
  warning: "text-cb-warning",
  neutral: "text-muted",
};

const ROW_SURFACE: Record<StageStatus, string> = {
  done: "border-l-2 border-l-transparent",
  current: "border-l-2 border-l-accent bg-wb-panel",
  future: "border-l-2 border-l-transparent",
  blocked: "border-l-2 border-l-cb-warning bg-wb-panel",
};

export function stageDomId(id: number): string {
  return `stage-${id}`;
}

export function Stage({
  stage,
  open,
  onToggle,
  children,
}: {
  stage: StageSummary;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  const base = stageDomId(stage.id);
  const headerId = `${base}-header`;
  const panelId = `${base}-panel`;
  const mark = STATUS_MARK[stage.status];
  return (
    <li
      id={base}
      data-status={stage.status}
      className={`scroll-mt-16 border-b border-wb-hairline ${ROW_SURFACE[stage.status]}`}
    >
      <h2 className="m-0">
        <button
          type="button"
          id={headerId}
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
          className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset"
        >
          <Icon
            icon={ChevronRight}
            size={14}
            className={open ? "rotate-90 text-faint transition-transform" : "text-faint transition-transform"}
          />
          <span className="w-4 font-mono text-xs tabular-nums text-faint">{stage.id}</span>
          <span className="w-24 shrink-0 text-sm font-semibold text-strong">{stage.title}</span>
          <span className={`min-w-0 flex-1 truncate text-sm ${TONE_TEXT[stage.tone]}`}>{stage.summary}</span>
          <Icon icon={mark.icon} size={16} label={mark.label} className={mark.className} />
        </button>
      </h2>
      {open ? (
        <div id={panelId} role="region" aria-labelledby={headerId} className="px-4 pb-6 pt-2">
          {children}
        </div>
      ) : null}
    </li>
  );
}
