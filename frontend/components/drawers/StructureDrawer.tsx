"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useRef, type KeyboardEvent } from "react";
import { CompareTab } from "@/components/CompareTab";
import { ErrorEnvelope } from "@/components/ErrorEnvelope";
import { StructureTab } from "@/components/StructureTab";
import { conversionQuery } from "@/lib/api/queries";
import { toErrorEnvelope, useInspection } from "@/lib/api/useInspection";
import { withParams } from "@/lib/bench/urlState";
import { useConversionGeometry, useFileGeometry } from "@/lib/geometry/useGeometry";
import type { ConversionRecord } from "@/lib/report/types";

/**
 * The Structure drawer (pipeline bench S4; redesign §7). It replaces the `/f/[id]/structure` page
 * and the viewers that sat inside the conversion record.
 *
 * - On the bench it shows the uploaded file's own geometry.
 * - On a report route whose conversion wrote an output it has two modes: **Output** (the bytes the
 *   user downloads, with supplied quantities in violet) and **Compare** (source and output side by
 *   side, stacked to fit the drawer). `?compare=1` names Compare, so a link opens it directly.
 * - A refused conversion wrote nothing, so the drawer shows the source file, as on the bench.
 *
 * Mol* loads only when this drawer opens: `DrawerHost` reaches it through `next/dynamic`, and the
 * viewer itself sits behind its own `ssr: false` boundary.
 */

function FileStructure({ fileId }: { fileId: string }) {
  const geometry = useFileGeometry(fileId);
  const inspection = useInspection(fileId);
  const label = inspection.status === "ready" ? inspection.report.file.filename : undefined;
  return (
    <StructureTab geometryState={geometry} label={label} trajectorySource={{ kind: "file", fileId }} heading={false} />
  );
}

const MODES = [
  { id: "output", label: "Output" },
  { id: "compare", label: "Compare" },
] as const;
type Mode = (typeof MODES)[number]["id"];

const MODE_TAB =
  "rounded-t border border-b-0 border-line px-3 py-1.5 text-sm font-medium text-body " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent " +
  "aria-selected:bg-well aria-selected:text-strong";

function ConversionStructure({ conversionId, record }: { conversionId: string; record: ConversionRecord }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const mode: Mode = searchParams.get("compare") === "1" ? "compare" : "output";
  const tabs = useRef<Partial<Record<Mode, HTMLButtonElement | null>>>({});
  const outputGeometry = useConversionGeometry(conversionId, "output");

  function select(next: Mode) {
    const query = withParams(searchParams.toString(), { compare: next === "compare" ? "1" : null });
    router.replace(`${pathname}${query}`, { scroll: false });
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const next: Mode =
      event.key === "Home" ? "output" : event.key === "End" ? "compare" : mode === "output" ? "compare" : "output";
    select(next);
    tabs.current[next]?.focus();
  }

  return (
    <div className="space-y-3">
      <div role="tablist" aria-label="Structure view" className="flex flex-wrap gap-1 border-b border-line">
        {MODES.map(({ id, label }) => (
          <button
            key={id}
            ref={(node) => {
              tabs.current[id] = node;
            }}
            type="button"
            role="tab"
            id={`structure-mode-${id}`}
            aria-selected={mode === id}
            aria-controls={`structure-mode-panel-${id}`}
            tabIndex={mode === id ? 0 : -1}
            onClick={() => select(id)}
            onKeyDown={onKeyDown}
            className={MODE_TAB}
          >
            {label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`structure-mode-panel-${mode}`} aria-labelledby={`structure-mode-${mode}`}>
        {mode === "output" ? (
          <StructureTab
            geometryState={outputGeometry}
            conversionReport={record.conversion_report}
            trajectorySource={{ kind: "conversion", conversionId, side: "output" }}
            heading={false}
          />
        ) : (
          <CompareTab
            conversionId={conversionId}
            conversionReport={record.conversion_report}
            validationReport={record.validation_report ?? undefined}
            stacked
          />
        )}
      </div>
    </div>
  );
}

function ReportStructure({ fileId, conversionId }: { fileId: string; conversionId: string }) {
  const query = useQuery(conversionQuery(conversionId));
  if (query.isError) {
    return <ErrorEnvelope envelope={toErrorEnvelope(query.error, "NETWORK_ERROR", "Could not load this conversion.")} />;
  }
  const record = query.data as ConversionRecord | undefined;
  if (!record) {
    return (
      <p role="status" className="text-sm text-muted">
        Loading the conversion…
      </p>
    );
  }
  if (record.conversion_report.status === "refused") {
    return (
      <div className="space-y-3">
        <p className="text-sm text-body">This conversion was refused and wrote no output. The source file is shown.</p>
        <FileStructure fileId={fileId} />
      </div>
    );
  }
  return <ConversionStructure conversionId={conversionId} record={record} />;
}

export function StructureDrawer({ fileId, conversionId }: { fileId: string; conversionId: string | null }) {
  return conversionId ? <ReportStructure fileId={fileId} conversionId={conversionId} /> : <FileStructure fileId={fileId} />;
}

export default StructureDrawer;
