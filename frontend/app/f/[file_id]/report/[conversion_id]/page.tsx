"use client";

import { useParams } from "next/navigation";
import { PipelineBench } from "@/components/bench/PipelineBench";

/**
 * A conversion's durable record on the file bench (pipeline bench S3, D307; redesign §5): the same
 * five-stage ledger as `/f/[file_id]`, with stage 5 expanded to the record itself. The file id
 * rides in the URL (the record carries none of its own, Part 6 §4.4); the conversion id makes the
 * persisted record, not a live job, the source of stages 3 to 5, so the link keeps working after
 * the job and the output bytes have expired.
 */
export default function ReportTabPage() {
  const params = useParams<{ file_id: string; conversion_id: string }>();
  return <PipelineBench fileId={params.file_id} conversionId={params.conversion_id} />;
}
