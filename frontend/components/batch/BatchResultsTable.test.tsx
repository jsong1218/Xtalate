import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { BatchRow } from "@/lib/batch/rows";
import { BatchResultsTable } from "./BatchResultsTable";

/** Pipeline bench S5 (D309; redesign §8): stage 5 of a batch. */

function row(partial: Partial<BatchRow>): BatchRow {
  return {
    index: 1,
    fileId: "f1",
    childJobId: "c1",
    state: "completed",
    sourceFilename: "a.xyz",
    sourceFormat: "xyz",
    kept: 3,
    dropped: 1,
    assumed: 0,
    validation: "passed",
    outcome: "converted",
    reason: null,
    conversionId: "conv1",
    download: null,
    ...partial,
  };
}

describe("BatchResultsTable", () => {
  it("links a converted file to its report on its own bench", () => {
    render(<BatchResultsTable rows={[row({})]} targetName="CIF" />);
    expect(screen.getByRole("link", { name: "a.xyz" })).toHaveAttribute("href", "/f/f1/report/conv1");
    const cells = within(screen.getByTestId("batch-result-row")).getAllByRole("cell");
    expect(cells.map((c) => c.textContent)).toEqual(["a.xyz", "xyz", "3", "1", "0", "Passed", "Converted"]);
  });

  it("shows a refused file's reason in the Status cell and dashes for counts", () => {
    render(
      <BatchResultsTable
        rows={[row({ outcome: "refused", kept: null, dropped: null, assumed: null, validation: null, conversionId: null, reason: "Needs a lattice." })]}
        targetName="CIF"
      />,
    );
    const r = screen.getByTestId("batch-result-row");
    expect(within(r).getByText("Refused")).toBeInTheDocument();
    expect(within(r).getByText("Needs a lattice.")).toBeInTheDocument();
    expect(within(r).getAllByText("–")).toHaveLength(4);
    expect(within(r).queryByRole("link")).toBeNull();
  });

  it("offers Resolve for a file waiting on a decision, opening that file's bench", () => {
    render(
      <BatchResultsTable
        rows={[row({ state: "awaiting_recovery", outcome: null, kept: null, dropped: null, assumed: null, validation: null, conversionId: null, childJobId: "c7", fileId: "f7" })]}
        targetName={null}
      />,
    );
    expect(screen.getByText("Waiting on a decision")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Resolve" })).toHaveAttribute("href", "/f/f7?job=c7");
  });
});
