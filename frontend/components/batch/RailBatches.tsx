"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight } from "lucide-react";
import { Icon } from "@/components/ui/Icon";
import { jobQuery } from "@/lib/api/queries";
import { useRememberedBatches, type RememberedBatch } from "@/lib/batch/remembered";
import { batchTallyLine } from "@/lib/batch/tally";

/** How many remembered batches the rail lists; the full list is on /history. */
const RAIL_BATCHES = 3;

/**
 * The rail's batch groups (pipeline bench S5, D309; redesign §8): each batch this browser started
 * is one entry, "Batch · N → FMT", with its tally line and a collapsible list of its files. The
 * group starts collapsed, so a file in a batch is not listed twice on first sight.
 */
function RailBatch({
  batch,
  names,
  activeBatchId,
}: {
  batch: RememberedBatch;
  names: Map<string, string>;
  activeBatchId: string | null;
}) {
  const [open, setOpen] = useState(false);
  const job = useQuery(jobQuery(batch.job_id));
  const tally = job.data ? batchTallyLine(job.data) : job.isError ? "No longer on the server" : "Loading…";
  const listId = `rail-batch-${batch.job_id}`;
  const active = batch.job_id === activeBatchId;
  return (
    <li data-testid="rail-batch">
      <div className="flex items-start gap-1">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={listId}
          aria-label={open ? "Hide this batch's files" : "Show this batch's files"}
          onClick={() => setOpen((v) => !v)}
          className="mt-1 rounded p-0.5 text-faint hover:text-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Icon icon={ChevronRight} size={14} className={open ? "rotate-90 transition-transform" : "transition-transform"} />
        </button>
        <Link
          href={`/b/${batch.job_id}`}
          aria-current={active ? "page" : undefined}
          className={`flex min-w-0 flex-1 flex-col gap-1 rounded-md px-2 py-1.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
            active ? "bg-well text-strong" : "text-body hover:bg-well/60"
          }`}
        >
          <span className="truncate">
            Batch · {batch.file_ids.length} → {batch.target_format_name}
          </span>
          <span className="text-xs text-faint">{tally}</span>
        </Link>
      </div>
      {open ? (
        <ul id={listId} className="ml-6 space-y-0.5 border-l border-wb-hairline pl-2">
          {batch.file_ids.map((id, i) => (
            <li key={id}>
              <Link
                href={`/f/${id}`}
                className="block truncate rounded-md px-2 py-1 text-xs text-body hover:bg-well/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {names.get(id) ?? `File ${i + 1}`}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </li>
  );
}

export function RailBatches({ names }: { names: Map<string, string> }) {
  const pathname = usePathname();
  const activeBatchId = /^\/b\/([^/?#]+)/.exec(pathname ?? "")?.[1] ?? null;
  const batches = useRememberedBatches().slice(0, RAIL_BATCHES);
  if (batches.length === 0) return null;
  return (
    <div className="border-t border-wb-hairline px-3 py-2">
      <h3 className="px-2 text-xs font-semibold uppercase tracking-wide text-faint">Batches</h3>
      <ul className="mt-1 space-y-0.5">
        {batches.map((b) => (
          <RailBatch key={b.job_id} batch={b} names={names} activeBatchId={activeBatchId} />
        ))}
      </ul>
    </div>
  );
}
