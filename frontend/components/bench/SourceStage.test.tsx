import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import discovery from "@/lib/discovery/__fixtures__/discovery.extxyz.json";
import type { DiscoveryReport } from "@/lib/report/types";
import { SourceStage } from "./SourceStage";

/**
 * Stage 1's body (pipeline bench S2, D306). It gives the facts behind the sniffer's verdict (the
 * verdict itself lives in the stage header) and keeps the manual format override, which reports a
 * choice back as `undefined` when the reader returns to the detected format.
 */

const report = discovery as unknown as DiscoveryReport;

describe("SourceStage", () => {
  it("lists the source facts without repeating the header's verdict", () => {
    render(<SourceStage report={report} override={undefined} onOverride={() => {}} />);
    const strip = screen.getByLabelText("Source file");
    expect(strip).toHaveTextContent("Extended XYZ");
    expect(strip).toHaveTextContent("90%");
    expect(strip).toHaveTextContent("237 B");
    expect(strip).toHaveTextContent("638bbb0deb73…");
    expect(screen.queryByText(/^Detected/)).not.toBeInTheDocument();
  });

  it("offers the sniff candidates as an override and clears it on the detected format", () => {
    const onOverride = vi.fn();
    render(<SourceStage report={report} override={undefined} onOverride={onOverride} />);
    const select = screen.getByRole("combobox", { name: "Read this file as" });
    fireEvent.change(select, { target: { value: "xyz" } });
    expect(onOverride).toHaveBeenLastCalledWith("xyz");
    fireEvent.change(select, { target: { value: "extxyz" } });
    expect(onOverride).toHaveBeenLastCalledWith(undefined);
  });

  it("says a manually set format was set manually", () => {
    const overridden = { ...report, format: { ...report.format, overridden: true } };
    render(<SourceStage report={overridden} override="extxyz" onOverride={() => {}} />);
    expect(screen.getByLabelText("Source file")).toHaveTextContent("set manually");
  });
});
