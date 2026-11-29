import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { SHORTCUTS } from "@/lib/shortcuts";
import { ShortcutSheet } from "./ShortcutSheet";

describe("ShortcutSheet", () => {
  it("opens on ? and lists every row of the shortcut table", async () => {
    const user = userEvent.setup();
    render(<ShortcutSheet />);
    expect(screen.queryByRole("dialog")).toBeNull();

    await user.keyboard("?");
    const dialog = screen.getByRole("dialog", { name: "Keyboard shortcuts" });
    const rows = within(dialog).getAllByRole("row").slice(1);
    expect(rows).toHaveLength(SHORTCUTS.length);
    for (const row of SHORTCUTS) {
      expect(within(dialog).getByText(row.description)).toBeInTheDocument();
    }
  });

  it("opens from its trigger, closes on Escape and returns focus there", async () => {
    const user = userEvent.setup();
    render(<ShortcutSheet />);
    const trigger = screen.getByTestId("shortcut-sheet-trigger");

    await user.click(trigger);
    expect(screen.getByRole("dialog", { name: "Keyboard shortcuts" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(trigger).toHaveFocus();
  });

  it("does not open while typing ? in a field", async () => {
    const user = userEvent.setup();
    render(
      <>
        <input aria-label="Search" />
        <ShortcutSheet />
      </>,
    );
    await user.type(screen.getByRole("textbox", { name: "Search" }), "?");
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
