import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { REPORT_GROUPING_STORAGE_KEY } from "@/lib/report/grouping";
import type { ConversionReport } from "@/lib/report/types";
import { ConversionReportPanel } from "./ConversionReportPanel";
import completedReport from "./__fixtures__/conversion.completed.json";

/**
 * The Conversion Report panel, proven against the Part 4 §5 worked report committed verbatim as a
 * fixture. The load-bearing assertions are the **row counts against the fixture arrays**: if a
 * section ever silently drops an entry, the count diverges and the test fails loudly — that is the
 * whole point of the panel (no silent loss, including in the loss report itself).
 */
const report = completedReport as unknown as ConversionReport;

afterEach(() => {
  // The panel persists its grouping choice (S3) — clear it so a Category toggle in one test can
  // never leak into another (the panel initializes its mode from localStorage).
  window.localStorage.removeItem(REPORT_GROUPING_STORAGE_KEY);
});

describe("ConversionReportPanel (Part 4 §2 / Part 7 §4.3)", () => {
  it("renders one row per entry in every section — counts match the report arrays", () => {
    render(<ConversionReportPanel report={report} />);

    expect(screen.getAllByTestId("preserved-row")).toHaveLength(report.preserved.length);
    expect(screen.getAllByTestId("removed-row")).toHaveLength(report.removed.length);
    expect(screen.getAllByTestId("assumption-row")).toHaveLength(report.assumptions.length);
    expect(screen.getAllByTestId("supplied-row")).toHaveLength(report.supplied.length);
    expect(screen.getAllByTestId("warning-row")).toHaveLength(report.warnings.length);
  });

  it("renders every supplied entry even when its assumption id matches nothing (row completeness)", () => {
    const orphaned = structuredClone(completedReport) as unknown as ConversionReport;
    orphaned.supplied[0].from_assumption = "A_NONEXISTENT";
    render(<ConversionReportPanel report={orphaned} />);
    // No entry may vanish through the assumption join — one rendered row per supplied element.
    expect(screen.getAllByTestId("supplied-row")).toHaveLength(orphaned.supplied.length);
  });

  it("shows each Removed reason verbatim, never paraphrased", () => {
    render(<ConversionReportPanel report={report} />);
    for (const entry of report.removed) {
      expect(screen.getByText(entry.reason)).toBeInTheDocument();
    }
  });

  it("groups Supplied fields under the Assumption that authorized them", () => {
    render(<ConversionReportPanel report={report} />);
    // Every supplied row is nested inside an assumption row, never orphaned as a sibling.
    const assumptionRows = screen.getAllByTestId("assumption-row");
    const rowsWithSupplied = assumptionRows.filter(
      (row) => within(row).queryAllByTestId("supplied-row").length > 0,
    );
    // A2 (missing_lattice) authorized both supplied fields; A1 (frame_selection) supplied nothing.
    expect(rowsWithSupplied).toHaveLength(1);
    expect(within(rowsWithSupplied[0]).getAllByTestId("supplied-row")).toHaveLength(2);
  });

  it("leads with the source → target header from the report, not a hard-coded string", () => {
    render(<ConversionReportPanel report={report} />);
    expect(screen.getByText(report.source.filename)).toBeInTheDocument();
    expect(screen.getByText(report.target.filename)).toBeInTheDocument();
  });

  it("names each field in plain language, with its canonical path beside it in mono (D307)", () => {
    render(<ConversionReportPanel report={report} />);
    // "atoms.symbols" → "Chemical species (symbols)": the plain label always renders, and the path
    // sits beside it as the code, never in its place (plain language, code beside it).
    expect(screen.getByText("Chemical species (symbols)")).toBeInTheDocument();
    const path = screen.getByText("atoms.symbols");
    expect(path.className).toContain("font-mono");
    expect(path.closest("td")).toBe(screen.getByText("Chemical species (symbols)").closest("td"));
  });

  it("elevates the count chips into a distinct at-a-glance summary band (S4)", () => {
    render(<ConversionReportPanel report={report} />);
    const band = screen.getByTestId("report-summary-band");
    // The band *contains* the chips — the summary is the chips elevated, not a second accounting.
    expect(within(band).getByLabelText("Conversion summary")).toBeInTheDocument();
  });

  it("keeps distinct-typed sections flat — no sub-header of one (S4)", () => {
    // The worked fixture has one warning and three Removed entries of distinct canonical categories,
    // so nothing repeats: no sub-header row fires, and each section is a plain run of rows.
    render(<ConversionReportPanel report={report} />);
    expect(screen.queryByTestId("report-subgroup")).not.toBeInTheDocument();
  });

  it("heads a flood of same-code warnings with a sub-header row per code, nothing hidden (S4, D307)", () => {
    // A trajectory-scale flood: many frames raising the same code, plus a second distinct code.
    const flood = structuredClone(completedReport) as unknown as ConversionReport;
    flood.warnings = [
      ...Array.from({ length: 5 }, (_, i) => ({
        code: "COORDINATE_REPRESENTATION_CHANGED",
        message: `Frame ${i}: coordinates rewritten.`,
        source: "capability" as const,
      })),
      { code: "FORMAT_LOSSY_NOTE", message: "Precision note.", source: "capability" as const },
    ];
    render(<ConversionReportPanel report={flood} />);

    // Once a code repeats, each distinct code heads its run with a sub-header row. A sub-header is
    // a table row, not a disclosure, so nothing can be folded away (the never-buried promise).
    const groups = screen.getAllByTestId("report-subgroup");
    expect(groups).toHaveLength(2);
    // Row completeness survives grouping: one warning row per warning, every verbatim message shown.
    expect(screen.getAllByTestId("warning-row")).toHaveLength(flood.warnings.length);
    for (const warning of flood.warnings) {
      expect(screen.getByText(warning.message)).toBeInTheDocument();
    }
    // The repeated code heads its run once, with its count.
    expect(within(groups[0]).getByText("COORDINATE_REPRESENTATION_CHANGED")).toBeInTheDocument();
    expect(within(groups[0]).getByText("(5)")).toBeInTheDocument();
  });

  it("heads a repeated Removed category with a sub-header row, every row still shown (S4, D307)", () => {
    const many = structuredClone(completedReport) as unknown as ConversionReport;
    many.removed = [
      { path: "dynamics.forces", reason: "no forces", detail: null },
      { path: "dynamics.velocities", reason: "no velocities", detail: null },
      { path: "electronic.total_energy", reason: "no energy", detail: null },
    ];
    render(<ConversionReportPanel report={many} />);

    // "dynamics" repeats, so each of the two categories heads its run with a sub-header row.
    const groups = screen.getAllByTestId("report-subgroup");
    expect(groups).toHaveLength(2);
    // No Removed row is lost to the regrouping, and each reason stays verbatim.
    expect(screen.getAllByTestId("removed-row")).toHaveLength(many.removed.length);
    for (const entry of many.removed) {
      expect(screen.getByText(entry.reason)).toBeInTheDocument();
    }
    // The category heads its group in plain words, not a raw path.
    expect(within(groups[0]).getByText("Dynamics")).toBeInTheDocument();
  });

  it("the no-loss invariant: default-complete, filter-narrowable, forced-loss visible (S3)", () => {
    render(<ConversionReportPanel report={report} />);

    // Default, unfiltered: the rendered row set equals the report model's full row set — nothing
    // filtered away by default, including the forced losses (the poscar target *cannot* store
    // forces/energy, and the single-structure target *must* drop frames — the fixture is a
    // forced-loss conversion, D245's guard case).
    expect(screen.getAllByTestId("preserved-row")).toHaveLength(report.preserved.length);
    expect(screen.getAllByTestId("removed-row")).toHaveLength(report.removed.length);
    expect(screen.getAllByTestId("assumption-row")).toHaveLength(report.assumptions.length);
    const forcedLossReason = "Target format stores a single structure (max_frames = 1).";
    expect(screen.getByText(forcedLossReason)).toBeInTheDocument();

    // Filter narrows the *visible* rows only…
    fireEvent.click(screen.getByRole("button", { name: /^Kept/ }));
    expect(screen.queryByTestId("removed-row")).not.toBeInTheDocument();
    expect(screen.queryByText(forcedLossReason)).not.toBeInTheDocument();
    expect(screen.getAllByTestId("preserved-row")).toHaveLength(report.preserved.length);

    // …and restoring All brings the full set back — the forced losses are visible again.
    fireEvent.click(screen.getByRole("button", { name: /^All/ }));
    expect(screen.getAllByTestId("removed-row")).toHaveLength(report.removed.length);
    expect(screen.getAllByTestId("preserved-row")).toHaveLength(report.preserved.length);
    expect(screen.getByText(forcedLossReason)).toBeInTheDocument();
  });

  it("category grouping shows the same rows, re-organized (no row dropped by the toggle)", () => {
    render(<ConversionReportPanel report={report} />);
    const outcomeCounts = {
      preserved: screen.getAllByTestId("preserved-row").length,
      removed: screen.getAllByTestId("removed-row").length,
      assumption: screen.getAllByTestId("assumption-row").length,
    };

    fireEvent.click(screen.getByRole("button", { name: "Category" }));
    expect(screen.getAllByTestId("preserved-row")).toHaveLength(outcomeCounts.preserved);
    expect(screen.getAllByTestId("removed-row")).toHaveLength(outcomeCounts.removed);
    expect(screen.getAllByTestId("assumption-row")).toHaveLength(outcomeCounts.assumption);
    // Same rows, bucketed by canonical category — the Categories mix outcomes.
    expect(screen.getByTestId("report-section-category-cell")).toBeInTheDocument();
    expect(screen.getByTestId("report-section-category-dynamics")).toBeInTheDocument();
  });

  it("shows the quantitative loss in mono (a source value is always visually a value)", () => {
    render(<ConversionReportPanel report={report} />);
    const lost = screen.getByTestId("report-section-lost");
    const frameDrop = within(lost).getByText("9 of 10 frames dropped; frame 9 retained per A1.");
    // The S3 row law: the source value renders in the mono DataValue, never plain prose.
    expect(frameDrop.className).toContain("font-mono");
  });

  it("j/k move focus between report rows (S4 row keyboard nav)", () => {
    render(<ConversionReportPanel report={report} />);
    const rows = screen.getAllByTestId("removed-row");
    expect(rows.length).toBeGreaterThan(1);

    // The rows are script-focusable but not in the Tab order.
    expect(rows[0]).toHaveAttribute("tabindex", "-1");

    // `j` from inside the panel drops focus onto the first row.
    rows[1].focus();
    fireEvent.keyDown(rows[1], { key: "k" });
    expect(document.activeElement).toBe(rows[0]);
    fireEvent.keyDown(rows[0], { key: "j" });
    expect(document.activeElement).toBe(rows[1]);
  });

  it("omits empty loss sections but never the affirmative summary (empty-state)", () => {
    // A clean conversion: everything preserved, nothing removed, assumed, or warned. The loss
    // sections are absent (a heading with zero rows would be noise), but the always-present summary
    // chips still account for the zeros — so omission is never a silent blank.
    const lossless: ConversionReport = {
      ...report,
      removed: [],
      supplied: [],
      assumptions: [],
      warnings: [],
    };
    render(<ConversionReportPanel report={lossless} />);
    expect(screen.getAllByTestId("preserved-row")).toHaveLength(report.preserved.length);
    expect(screen.queryByTestId("removed-row")).not.toBeInTheDocument();
    expect(screen.queryByTestId("assumption-row")).not.toBeInTheDocument();
    expect(screen.queryByTestId("warning-row")).not.toBeInTheDocument();
    // The affirmative zero accounting survives in the chips.
    expect(screen.getByText("0 fields removed")).toBeInTheDocument();
  });
});
