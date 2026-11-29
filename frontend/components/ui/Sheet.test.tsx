import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRef, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Sheet } from "./Sheet";

describe("Sheet", () => {
  it("renders nothing while closed", () => {
    render(
      <Sheet open={false} onClose={() => {}} title="Shortcuts">
        <p>body</p>
      </Sheet>,
    );
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("is a modal dialog named by its title, with a labelled close button, and takes focus", () => {
    render(
      <Sheet open onClose={() => {}} title="Shortcuts">
        <p>body</p>
      </Sheet>,
    );
    const dialog = screen.getByRole("dialog", { name: "Shortcuts" });
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(screen.getByRole("button", { name: "Close Shortcuts" })).toBeTruthy();
    expect(dialog.contains(document.activeElement)).toBe(true);
  });

  it("closes on Escape and on the close button", async () => {
    const onClose = vi.fn();
    render(
      <Sheet open onClose={onClose} title="Shortcuts">
        <p>body</p>
      </Sheet>,
    );
    await userEvent.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
    await userEvent.click(screen.getByRole("button", { name: "Close Shortcuts" }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("returns focus to the opener when it closes", async () => {
    function Harness() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            open
          </button>
          <Sheet open={open} onClose={() => setOpen(false)} title="Shortcuts">
            <p>body</p>
          </Sheet>
        </>
      );
    }
    render(<Harness />);
    const opener = screen.getByRole("button", { name: "open" });
    await userEvent.click(opener);
    expect(screen.getByRole("dialog")).toBeTruthy();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it("keeps focus on a control inside the panel when the parent re-renders with a new onClose", async () => {
    function Harness() {
      const [n, setN] = useState(0);
      return (
        <>
          <button type="button" onClick={() => setN(n + 1)}>
            bump {n}
          </button>
          <Sheet open onClose={() => setN(-1)} title="Shortcuts">
            <button type="button">inner</button>
          </Sheet>
        </>
      );
    }
    render(<Harness />);
    const inner = screen.getByRole("button", { name: "inner" });
    inner.focus();
    expect(document.activeElement).toBe(inner);
    // Re-render the parent without moving focus off the inner control.
    await act(async () => {
      screen.getByRole("button", { name: /bump/ }).dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    expect(screen.getByRole("button", { name: "bump 1" })).toBeTruthy();
    expect(document.activeElement).toBe(inner);
  });

  it("traps Tab inside the panel", async () => {
    render(
      <Sheet open onClose={() => {}} title="Shortcuts">
        <button type="button">first</button>
        <button type="button">last</button>
      </Sheet>,
    );
    screen.getByRole("button", { name: "last" }).focus();
    await userEvent.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Close Shortcuts" }));
    await userEvent.tab({ shift: true });
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "last" }));
  });

  it("closes only the topmost of two stacked sheets on Escape", async () => {
    const outer = vi.fn();
    const inner = vi.fn();
    render(
      <>
        <Sheet open onClose={outer} title="Outer">
          <p>outer</p>
        </Sheet>
        <Sheet open onClose={inner} title="Inner">
          <p>inner</p>
        </Sheet>
      </>,
    );
    await userEvent.keyboard("{Escape}");
    expect(inner).toHaveBeenCalledTimes(1);
    expect(outer).not.toHaveBeenCalled();
  });

  it("gives two sheets with the same title distinct title ids", () => {
    render(
      <>
        <Sheet open onClose={() => {}} title="Same">
          <p>a</p>
        </Sheet>
        <Sheet open onClose={() => {}} title="Same">
          <p>b</p>
        </Sheet>
      </>,
    );
    const ids = screen.getAllByRole("dialog").map((d) => d.getAttribute("aria-labelledby"));
    expect(ids[0]).not.toBe(ids[1]);
  });

  it("falls back to returnFocusRef when it was opened with nothing focused", () => {
    function Harness({ open }: { open: boolean }) {
      const ref = useRef<HTMLButtonElement>(null);
      return (
        <>
          <button ref={ref} type="button">
            fallback
          </button>
          <Sheet open={open} onClose={() => {}} title="Shortcuts" returnFocusRef={ref}>
            <p>body</p>
          </Sheet>
        </>
      );
    }
    const { rerender } = render(<Harness open />);
    rerender(<Harness open={false} />);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "fallback" }));
  });
});

