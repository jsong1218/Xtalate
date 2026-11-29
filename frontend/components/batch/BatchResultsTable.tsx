"use client";

import Link from "next/link";
import { StatusCell, Table, Td, Th, type StatusTone } from "@/components/ui/Table";
import type { BatchRow } from "@/lib/batch/rows";

/**
 * Stage 5 of a batch (pipeline bench S5, D309; redesign §8): one row per file, File · Source ·
 * Kept · Dropped · Assumed · Validation · Status. A finished row links to that file's report on its
 * own bench; a row waiting on a decision links to that file's bench, where the decision is made;
 * a refused or failed row carries the service's own reason in the Status cell. A value the service
 * has not returned yet is a dash, never a zero (P3).
 */

const STATE_WORDS: Record<string, string> = {
  queued: "Queued",
  running: "Running",
  awaiting_recovery: "Waiting on a decision",
  cancelled: "Cancelled",
  expired: "Expired, so refused",
};

function status(row: BatchRow): { tone: StatusTone; word: string } {
  if (row.outcome === "converted") return { tone: "preserve", word: "Converted" };
  if (row.outcome === "refused") return { tone: "removed", word: "Refused" };
  if (row.outcome === "failed") return { tone: "fail", word: "Failed" };
  if (row.state === "awaiting_recovery") return { tone: "assumption", word: STATE_WORDS.awaiting_recovery };
  return { tone: "neutral", word: STATE_WORDS[row.state] ?? row.state };
}

const VALIDATION_WORDS: Record<string, string> = {
  passed: "Passed",
  passed_with_warnings: "Passed with warnings",
  failed: "Failed",
};

function Count({ value }: { value: number | null }) {
  return <Td numeric>{value === null ? <span className="text-faint">–</span> : value}</Td>;
}

export function BatchResultsTable({ rows, targetName }: { rows: BatchRow[]; targetName: string | null }) {
  return (
    <div
      role="region"
      aria-label="Batch results"
      tabIndex={0}
      className="-mx-2 overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      <Table caption={`Each file in this batch${targetName ? `, converted to ${targetName}` : ""}`}>
        <thead>
          <tr>
            <Th>File</Th>
            <Th>Source</Th>
            <Th numeric>Kept</Th>
            <Th numeric>Dropped</Th>
            <Th numeric>Assumed</Th>
            <Th>Validation</Th>
            <Th>Status</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const s = status(row);
            const name = row.sourceFilename ?? `File ${row.index}`;
            return (
              <tr key={row.childJobId} data-testid="batch-result-row">
                <Td className="break-all">
                  {row.conversionId ? (
                    <Link
                      href={`/f/${row.fileId}/report/${row.conversionId}`}
                      className="text-accent-text underline underline-offset-2"
                    >
                      {name}
                    </Link>
                  ) : (
                    name
                  )}
                </Td>
                <Td className="font-mono text-xs">{row.sourceFormat ?? <span className="text-faint">–</span>}</Td>
                <Count value={row.kept} />
                <Count value={row.dropped} />
                <Count value={row.assumed} />
                <Td>{row.validation ? VALIDATION_WORDS[row.validation] ?? row.validation : <span className="text-faint">–</span>}</Td>
                <StatusCell tone={s.tone}>
                  <span className="flex flex-col gap-0.5">
                    <span>{s.word}</span>
                    {row.reason ? <span className="text-xs text-body">{row.reason}</span> : null}
                    {row.state === "awaiting_recovery" ? (
                      <Link
                        href={`/f/${row.fileId}?job=${row.childJobId}`}
                        className="text-xs font-medium text-accent-text underline underline-offset-2"
                      >
                        Resolve
                      </Link>
                    ) : null}
                  </span>
                </StatusCell>
              </tr>
            );
          })}
        </tbody>
      </Table>
    </div>
  );
}
