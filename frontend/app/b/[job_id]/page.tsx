"use client";

import { useParams } from "next/navigation";
import { BatchBench } from "@/components/batch/BatchBench";

/**
 * The batch bench (pipeline bench S5, D309; redesign §8): one page per batch parent job, with the
 * shared request folded and each file's outcome in one table.
 */
export default function BatchBenchPage() {
  const params = useParams<{ job_id: string }>();
  return <BatchBench jobId={params.job_id} />;
}
