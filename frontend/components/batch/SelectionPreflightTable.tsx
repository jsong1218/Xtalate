"use client";

import { Table, Td, Th } from "@/components/ui/Table";
import { useInspection } from "@/lib/api/useInspection";
import type { FormatCapabilities } from "@/lib/capabilities/types";
import { buildPreflightPreview } from "@/lib/preflight";

/**
 * The selection pre-flight table (pipeline bench S5, D309; redesign §8): one row per ticked file,
 * File · Kept · Dropped · Needs decision against the shared target. Each row runs the same per-file
 * pre-flight the single-file bench does (`buildPreflightPreview` over that file's Discovery
 * Report), so the batch shows the identical prediction, never a second computation of it.
 */
function PreflightRow({ fileId, target }: { fileId: string; target: FormatCapabilities | null }) {
  const inspection = useInspection(fileId);
  if (inspection.status === "loading") {
    return (
      <tr>
        <Td className="font-mono text-xs">{fileId}</Td>
        <Td colSpan={3} className="text-muted">
          Reading this file…
        </Td>
      </tr>
    );
  }
  if (inspection.status === "error") {
    return (
      <tr>
        <Td className="font-mono text-xs">{fileId}</Td>
        <Td colSpan={3} className="text-cb-fail">
          Could not read this file ({inspection.error.error.code}).
        </Td>
      </tr>
    );
  }
  const report = inspection.report;
  const name = report.file.filename ?? fileId;
  if (!target) {
    return (
      <tr>
        <Td className="break-all">{name}</Td>
        <Td colSpan={3} className="text-muted">
          Choose a target to see what would carry.
        </Td>
      </tr>
    );
  }
  const preview = buildPreflightPreview(report, target);
  return (
    <tr data-testid="selection-preflight-row">
      <Td className="break-all">{name}</Td>
      <Td numeric>{preview.carry.length}</Td>
      <Td numeric>{preview.drop.length}</Td>
      <Td numeric>{preview.recover.length}</Td>
    </tr>
  );
}

export function SelectionPreflightTable({
  fileIds,
  target,
}: {
  fileIds: readonly string[];
  target: FormatCapabilities | null;
}) {
  return (
    <div
      role="region"
      aria-label="Selection pre-flight"
      tabIndex={0}
      className="-mx-2 overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      <Table caption={target ? `Pre-flight for each selected file, to ${target.format_name}` : "Selected files"}>
        <thead>
          <tr>
            <Th>File</Th>
            <Th numeric>Kept</Th>
            <Th numeric>Dropped</Th>
            <Th numeric>Needs decision</Th>
          </tr>
        </thead>
        <tbody>
          {fileIds.map((id) => (
            <PreflightRow key={id} fileId={id} target={target} />
          ))}
        </tbody>
      </Table>
    </div>
  );
}
