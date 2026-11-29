"use client";

import { Suspense } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Kbd } from "@/components/ui/Kbd";
import { ShortcutSheet } from "@/components/shell/ShortcutSheet";
import { jobQuery } from "@/lib/api/queries";
import { useInspection } from "@/lib/api/useInspection";
import { activeFileIdFrom } from "@/lib/workspace/activeFile";

/**
 * The workbench status bar (bottom row of `WorkbenchLayout`, design spec §"Shell architecture" —
 * Status bar row: "file · format · atoms · frames · job state · demo/auto-expire indicator").
 *
 * Self-contained like `Toolbar`: no props from `WorkbenchLayout`. The active file id comes from
 * `usePathname()` through the shared `activeFileIdFrom`, and the file facts from the *same*
 * `useInspection(fileId)` hook the Inspect page calls — one request per file id, deduped by
 * react-query, never a bespoke fetch here.
 *
 * **Job state (pipeline bench S1).** While a conversion runs, its id is the `?job=` search param.
 * The bar reads it and observes the *same* `jobQuery(jobId)` the Convert page's `ConversionJob`
 * observes (one shared cache key, so no second poll), and says the state in a polite live region
 * that is always mounted, so a change is announced without stealing focus. The bench's "stage N of
 * 5" waits for the stage derivation in S2; guessing it from the route would be wrong once the
 * routes collapse.
 *
 * The demo/auto-expire indicator is a compact, static hint — unlike the full `DemoBanner` (which
 * reads the live `/v1/limits` cap), the status bar only needs to say a session is ephemeral, so it
 * adds no query of its own. Gated on `NEXT_PUBLIC_DEMO_BANNER`, exactly like `DemoBanner`; a
 * self-hosted instance renders neither.
 */

/** Plain words for each job state; an unknown state is shown as the engine spelled it. */
const JOB_STATE_WORDS: Record<string, string> = {
  queued: "Queued",
  running: "Running",
  awaiting_recovery: "Waiting for your decision",
  completed: "Completed",
  failed: "Failed",
  cancelled: "Cancelled",
  expired: "Expired",
};

function JobStateText({ jobId }: { jobId: string }) {
  const job = useQuery(jobQuery(jobId));
  if (job.isError) return <>Job status unavailable</>;
  const state = job.data?.state;
  if (!state) return <>Job: checking…</>;
  return <>Job: {JOB_STATE_WORDS[state] ?? state}</>;
}

function JobStateFromUrl() {
  const jobId = useSearchParams().get("job");
  return jobId ? <JobStateText jobId={jobId} /> : null;
}

/** Always mounted, so screen readers hear each change; empty when no job is in the URL. */
function JobState() {
  return (
    <span
      aria-live="polite"
      data-testid="statusbar-job-state"
      className="shrink-0 whitespace-nowrap text-muted"
    >
      <Suspense fallback={null}>
        <JobStateFromUrl />
      </Suspense>
    </span>
  );
}

function ShortcutHint() {
  return (
    <span className="hidden shrink-0 items-center gap-1 text-faint sm:inline-flex">
      <Kbd>⌘</Kbd>
      <Kbd>K</Kbd>
      <span className="sr-only">or Control K</span>
      <span>commands</span>
    </span>
  );
}

function DemoIndicator() {
  const enabled = process.env.NEXT_PUBLIC_DEMO_BANNER === "1";
  if (!enabled) return null;
  return (
    <span data-testid="statusbar-demo-indicator" className="shrink-0 text-faint">
      Demo · session auto-expires
    </span>
  );
}

/** The file · format · atoms · frames facts, for the active file. Loading and error are rendered
 *  honestly rather than as a silent blank. */
function FileFacts({ fileId }: { fileId: string }) {
  const inspection = useInspection(fileId);

  if (inspection.status === "loading") {
    return (
      <span role="status" className="truncate text-muted">
        Inspecting…
      </span>
    );
  }
  if (inspection.status === "error") {
    return <span className="truncate text-muted">Inspection unavailable.</span>;
  }

  const { report } = inspection;
  return (
    <span data-testid="statusbar-facts" className="flex min-w-0 flex-1 items-center gap-2">
      {/* The filename and format name are the two fields with no length bound (P3/P1 honesty means
          this shows the real string, however long) — each gets its own `min-w-0` so it can actually
          shrink and ellipsize as a flex item (a flex child's default `min-width` is its own content
          size, which silently defeats `truncate` and, left unfixed, forces the whole single-column
          grid — this footer shares its column with the toolbar and center above it — wider than the
          viewport on a narrow phone; the fixed short facts (`· N atoms · N frames`) get `shrink-0`
          instead so they never lose their digits to an ellipsis). */}
      <span className="min-w-0 shrink truncate">{report.file.filename}</span>
      <span aria-hidden="true" className="shrink-0 text-faint">
        ·
      </span>
      <span className="min-w-0 shrink truncate">{report.format.format_name}</span>
      <span aria-hidden="true" className="shrink-0 text-faint">
        ·
      </span>
      <span className="shrink-0 whitespace-nowrap">
        <span data-testid="statusbar-atom-count" className="font-mono text-strong">
          {report.structure.atom_count}
        </span>{" "}
        atoms
      </span>
      <span aria-hidden="true" className="shrink-0 text-faint">
        ·
      </span>
      <span className="shrink-0 whitespace-nowrap">
        <span data-testid="statusbar-frame-count" className="font-mono text-strong">
          {report.structure.frame_count}
        </span>{" "}
        frames
      </span>
    </span>
  );
}

export function StatusBar() {
  const pathname = usePathname();
  const fileId = activeFileIdFrom(pathname);

  return (
    <footer
      role="contentinfo"
      // `min-w-0`: the footer is itself a row of `WorkbenchLayout`'s single-column root grid
      // (`grid-rows-[auto_1fr_auto]`) — a grid item's automatic minimum width defaults to its
      // content's un-shrunk size (doubly so for a `display:flex` element like this one), which
      // silently overrides every `min-w-0`/`shrink`/`truncate` given to its own children above and
      // forces the *shared* grid column — and with it the toolbar and center above — wider than a
      // narrow phone's viewport. Zeroing it here is what lets the facts row's own truncation rules
      // actually take effect instead of being overruled by this ancestor.
      className="flex h-8 min-w-0 items-center justify-between gap-4 border-t border-wb-hairline bg-wb-status px-4 text-xs text-muted print:!hidden"
    >
      <span className="sr-only">Status bar</span>
      {fileId ? (
        <FileFacts fileId={fileId} />
      ) : (
        <span data-testid="statusbar-ready">Ready</span>
      )}
      <span className="flex shrink-0 items-center gap-4">
        <JobState />
        <DemoIndicator />
        <ShortcutHint />
        <ShortcutSheet />
      </span>
    </footer>
  );
}
