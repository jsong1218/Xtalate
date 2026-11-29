"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { jobQuery } from "@/lib/api/queries";
import { useRememberedBatches, type RememberedBatch } from "@/lib/batch/remembered";
import { batchTallyLine } from "@/lib/batch/tally";

/**
 * Batches on `/history` (pipeline bench S5, D309; redesign §8). The service lists conversions, not
 * jobs, so a batch parent is known only to the browser that started it. This section lists those
 * and says so; each child conversion is still in the history table below like any other.
 */
function BatchHistoryRow({ batch }: { batch: RememberedBatch }) {
  const job = useQuery(jobQuery(batch.job_id));
  const tally = job.data ? batchTallyLine(job.data) : job.isError ? "No longer on the server" : "Loading…";
  return (
    <li data-testid="history-batch" className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-2">
      <Link href={`/b/${batch.job_id}`} className="font-medium text-accent-text underline underline-offset-2">
        Batch · {batch.file_ids.length} → {batch.target_format_name}
      </Link>
      <span className="text-sm text-body">{tally}</span>
      <time dateTime={batch.created_at} className="text-xs text-faint">
        {new Date(batch.created_at).toLocaleString()}
      </time>
    </li>
  );
}

export function BatchHistoryRows() {
  const batches = useRememberedBatches();
  if (batches.length === 0) return null;
  return (
    <section aria-labelledby="history-batches-heading" className="space-y-2">
      <h2 id="history-batches-heading" className="text-lg font-semibold text-strong">
        Batches started in this browser
      </h2>
      <p className="max-w-2xl text-sm text-muted">
        Only batches started in this browser appear here. Each file in a batch is also listed below as
        its own conversion.
      </p>
      <ul className="divide-y divide-wb-hairline border-y border-wb-hairline">
        {batches.map((b) => (
          <BatchHistoryRow key={b.job_id} batch={b} />
        ))}
      </ul>
    </section>
  );
}
