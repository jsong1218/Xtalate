import type { Metadata } from "next";
import { BatchHistoryRows } from "@/components/history/BatchHistoryRows";
import { HistoryTable } from "@/components/history/HistoryTable";
import { BackLink } from "@/components/shell/BackLink";

/**
 * History (`/history`) — the durable list of past conversions (MASTER_SPEC Part 7 §2.6; slice
 * M33-S2). It puts one of the project's promises on screen: **reports outlive bytes**. A conversion
 * stays listed with its full report long after — and even because — its source upload is deleted;
 * "expired" is a rendered state with its explanation, never a surprise 404/410, and the list is
 * bounded (a record leaves history only when it passes report retention, not lingering as a husk).
 *
 * The page is a thin server shell: the table is a client component (cursor pagination + row actions
 * are interactive), and every load-bearing decision lives in the tested pieces it composes.
 */
export const metadata: Metadata = {
  title: "History — Xtalate",
};

export default function HistoryPage() {
  return (
    <div className="space-y-6">
      <BackLink href="/" label="Home" />
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">History</h1>
        <p className="max-w-2xl text-body">
          Every conversion this instance has run, newest first — with the loss summary visible on
          each row. A conversion&rsquo;s report stays readable even after its uploaded source file
          expires or is deleted.
        </p>
      </header>

      <BatchHistoryRows />
      <HistoryTable />
    </div>
  );
}
