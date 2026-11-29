import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { StageSummary } from "@/lib/bench/deriveStageState";
import { StageLedger } from "./StageLedger";
import { StageStrip } from "./StageStrip";

/**
 * The ledger and the strip (pipeline bench S2, D306; redesign §5). The contract under test is the
 * accessible shape: an ordered list of five stages, each an `<h2><button aria-expanded>` disclosure
 * whose body mounts only while open, and a strip that marks the derived current stage with
 * `aria-current="step"` whichever row the reader has expanded.
 */

const STAGES: StageSummary[] = [
  { id: 1, status: "done", title: "Source", summary: "Detected extXYZ, 98%", tone: "neutral" },
  { id: 2, status: "done", title: "Contents", summary: "8 atoms, 1 frame", tone: "neutral" },
  { id: 3, status: "current", title: "Target", summary: "Choose a target format", tone: "neutral" },
  { id: 4, status: "future", title: "Decisions", summary: "Nothing to decide yet", tone: "neutral" },
  { id: 5, status: "future", title: "Report", summary: "No report yet", tone: "neutral" },
];

describe("StageLedger", () => {
  it("renders five stages as an ordered list of h2 disclosures", () => {
    render(<StageLedger stages={STAGES} expanded={3} onToggle={() => {}} renderBody={(id) => <p>Body {id}</p>} />);
    const list = screen.getByRole("list", { name: "Conversion pipeline" });
    expect(list.tagName).toBe("OL");
    const rows = within(list).getAllByRole("listitem");
    expect(rows).toHaveLength(5);
    expect(within(list).getAllByRole("heading", { level: 2 })).toHaveLength(5);
    expect(rows.map((r) => r.getAttribute("data-status"))).toEqual(["done", "done", "current", "future", "future"]);
  });

  it("mounts only the open stage's body, labelled by its header", () => {
    const renderBody = vi.fn((id: number) => <p>Body {id}</p>);
    render(<StageLedger stages={STAGES} expanded={3} onToggle={() => {}} renderBody={renderBody} />);
    const header = screen.getByRole("button", { name: /Target/ });
    expect(header).toHaveAttribute("aria-expanded", "true");
    const panel = screen.getByRole("region", { name: /Target/ });
    expect(panel).toHaveTextContent("Body 3");
    expect(header).toHaveAttribute("aria-controls", panel.id);
    expect(screen.queryByText("Body 1")).not.toBeInTheDocument();
    expect(renderBody).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: /Source/ })).toHaveAttribute("aria-expanded", "false");
  });

  it("names each row's status and hands the toggle the stage id", () => {
    const onToggle = vi.fn();
    render(<StageLedger stages={STAGES} expanded={null} onToggle={onToggle} renderBody={() => null} />);
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
    const decisions = screen.getByRole("button", { name: /Decisions/ });
    expect(decisions).toHaveAccessibleName(/Not reached yet/);
    expect(screen.getByRole("button", { name: /Target/ })).toHaveAccessibleName(/Current step/);
    fireEvent.click(decisions);
    expect(onToggle).toHaveBeenCalledWith(4);
  });

  it("marks a blocked stage as waiting on the reader", () => {
    const blocked = STAGES.map((s) => (s.id === 4 ? { ...s, status: "blocked" as const, tone: "warning" as const } : s));
    render(<StageLedger stages={blocked} expanded={4} onToggle={() => {}} renderBody={() => null} />);
    expect(screen.getByRole("button", { name: /Decisions/ })).toHaveAccessibleName(/Waiting on you/);
  });
});

describe("StageStrip", () => {
  it("marks the derived current stage, not the expanded one", () => {
    const onSelect = vi.fn();
    render(<StageStrip stages={STAGES} current={3} expanded={1} onSelect={onSelect} />);
    const nav = screen.getByRole("navigation", { name: "Pipeline stages" });
    const buttons = within(nav).getAllByRole("button");
    expect(buttons).toHaveLength(5);
    expect(buttons[2]).toHaveAttribute("aria-current", "step");
    expect(buttons.filter((b) => b.hasAttribute("aria-current"))).toHaveLength(1);
    expect(buttons[0]).toHaveAttribute("data-expanded", "true");
    expect(buttons[2]).toHaveAttribute("aria-controls", "stage-3");
    fireEvent.click(buttons[4]);
    expect(onSelect).toHaveBeenCalledWith(5);
  });
});
