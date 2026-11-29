"use client";

import { Fragment, useEffect, useState } from "react";
import { LossTag } from "@/components/loss/icons";
import { Table, Td, Th } from "@/components/ui/Table";
import {
  DEFAULT_GROUPING_MODE,
  GROUPING_MODE_LABELS,
  loadGroupingMode,
  saveGroupingMode,
  type GroupingMode,
} from "@/lib/report/grouping";
import {
  FATE_KIND,
  FATE_LABELS,
  groupPredictionRows,
  type PredictionRow,
} from "@/lib/report/fieldTable";

/**
 * The bench's field table (pipeline bench S2, D306; redesign §5, D-B3).
 *
 * One row per canonical field: the path in mono, the prediction in the loss iconography and its
 * `--cb-*` colour, and the reason in the engine's own words. S2 ships the prediction mode that
 * stage 3 shows before anything is submitted; S3 adds the outcome mode (with the Residual column)
 * for stage 5. The reader can order the rows outcome-first or by schema category; the choice is
 * remembered in this browser and shared with the report.
 *
 * It is a prediction, and it says so in its caption: the conversion returns the binding report.
 */

const MODES: GroupingMode[] = ["outcome", "category"];

function OrderToggle({ mode, onChange }: { mode: GroupingMode; onChange: (m: GroupingMode) => void }) {
  return (
    <div role="group" aria-label="Order rows by" className="inline-flex items-center gap-2 text-xs">
      <span className="text-faint">Order by</span>
      {MODES.map((m) => (
        <button
          key={m}
          type="button"
          aria-pressed={mode === m}
          onClick={() => onChange(m)}
          className={`rounded-sm border px-2 py-0.5 ${
            mode === m ? "border-line-strong text-strong" : "border-line text-muted hover:text-strong"
          }`}
        >
          {GROUPING_MODE_LABELS[m]}
        </button>
      ))}
    </div>
  );
}

function FieldCell({ row }: { row: PredictionRow }) {
  return (
    <Td>
      <span className="block font-mono text-xs text-strong">{row.path ?? row.scenario}</span>
      <span className="block text-xs text-muted">{row.label}</span>
    </Td>
  );
}

export function FieldTable({
  mode,
  rows,
  targetName,
}: {
  mode: "prediction";
  rows: PredictionRow[];
  /** The target the prediction is for, named in the caption. */
  targetName: string;
}) {
  // Start on the default so the server render matches; the stored choice applies after mount.
  const [order, setOrder] = useState<GroupingMode>(DEFAULT_GROUPING_MODE);
  useEffect(() => setOrder(loadGroupingMode()), []);
  const choose = (next: GroupingMode) => {
    setOrder(next);
    saveGroupingMode(next);
  };

  const groups = groupPredictionRows(rows, order);
  const caption = `Pre-flight ${mode} for ${targetName}`;

  return (
    <div className="space-y-2" data-testid="preflight-overlay">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm text-muted">
          A prediction of converting to <strong className="text-strong">{targetName}</strong>, from
          this file&rsquo;s contents and the format&rsquo;s capabilities. The conversion returns the
          binding report.
        </p>
        <OrderToggle mode={order} onChange={choose} />
      </div>
      {rows.length === 0 ? (
        <p className="text-sm text-faint">Nothing in this file maps to this format.</p>
      ) : (
        <Table caption={caption}>
          <thead>
            <tr>
              <Th>Field</Th>
              <Th>Prediction</Th>
              <Th>Why</Th>
            </tr>
          </thead>
          <tbody>
            {groups.map((group) => (
              <Fragment key={group.key}>
                <tr>
                  <th
                    scope="colgroup"
                    colSpan={3}
                    className="bg-well px-2 py-1 text-left text-xs font-semibold text-strong"
                  >
                    {group.heading} <span className="font-normal text-faint">({group.rows.length})</span>
                  </th>
                </tr>
                {group.rows.length === 0 ? (
                  <tr>
                    <Td className="text-faint" colSpan={3}>
                      {group.key === "drop"
                        ? "Nothing would be dropped."
                        : group.key === "recover"
                          ? "No decision needed."
                          : "Nothing would carry."}
                    </Td>
                  </tr>
                ) : (
                  group.rows.map((row) => (
                    <tr key={row.id}>
                      <FieldCell row={row} />
                      <Td>
                        <LossTag kind={FATE_KIND[row.fate]}>{FATE_LABELS[row.fate]}</LossTag>
                      </Td>
                      <Td className="text-muted">{row.detail ?? "—"}</Td>
                    </tr>
                  ))
                )}
              </Fragment>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}
