"use client";

import { useParams } from "next/navigation";
import { PipelineBench } from "@/components/bench/PipelineBench";

/**
 * The file bench (pipeline bench S2, D306; redesign §5): one page per file, the five-stage ledger
 * from source to report. The old Inspect and Convert tabs are its first three stages; `?job=`
 * opens a conversion's decisions and report in place, and `?stage=` expands a row.
 */
export default function FileBenchPage() {
  const params = useParams<{ file_id: string }>();
  return <PipelineBench fileId={params.file_id} />;
}
