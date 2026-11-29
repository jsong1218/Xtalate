import { afterEach, describe, expect, it, vi } from "vitest";
import { renderHook } from "@testing-library/react";
import { SHORTCUTS, shortcutAction, useShortcut, type ShortcutAction } from "./shortcuts";

function keydown(key: string, target: EventTarget = document.body, init: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init });
  Object.defineProperty(event, "target", { value: target });
  return event;
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("shortcutAction", () => {
  it("maps every single key the table lists", () => {
    const expected: Record<string, ShortcutAction> = {
      "1": "stage-1",
      "5": "stage-5",
      j: "file-next",
      k: "file-prev",
      s: "drawer-structure",
      r: "drawer-raw",
      p: "drawer-provenance",
      a: "drawer-analysis",
      "/": "filter",
      "?": "help",
    };
    for (const [key, action] of Object.entries(expected)) {
      expect(shortcutAction(keydown(key))).toBe(action);
    }
  });

  it("is suppressed while focus is in an input, textarea, select or contenteditable", () => {
    const input = document.createElement("input");
    const textarea = document.createElement("textarea");
    const select = document.createElement("select");
    const editable = document.createElement("div");
    editable.contentEditable = "true";
    // jsdom does not implement isContentEditable; the browser does.
    Object.defineProperty(editable, "isContentEditable", { value: true });
    for (const el of [input, textarea, select, editable]) {
      expect(shortcutAction(keydown("s", el))).toBeNull();
      expect(shortcutAction(keydown("Enter", el))).toBeNull();
      expect(shortcutAction(keydown("k", el, { metaKey: true }))).toBeNull();
    }
  });

  it("ignores letters with a modifier, and capitals", () => {
    expect(shortcutAction(keydown("s", document.body, { ctrlKey: true }))).toBeNull();
    expect(shortcutAction(keydown("s", document.body, { altKey: true }))).toBeNull();
    expect(shortcutAction(keydown("S", document.body, { shiftKey: true }))).toBeNull();
  });

  it("opens the palette on ⌘K and Ctrl K", () => {
    expect(shortcutAction(keydown("k", document.body, { metaKey: true }))).toBe("palette");
    expect(shortcutAction(keydown("K", document.body, { ctrlKey: true }))).toBe("palette");
  });

  it("fires Enter only from a non-interactive focus position", () => {
    const button = document.createElement("button");
    const link = document.createElement("a");
    link.href = "/x";
    const region = document.createElement("div");
    region.tabIndex = 0;
    document.body.append(button, link, region);
    expect(shortcutAction(keydown("Enter"))).toBe("convert");
    expect(shortcutAction(keydown("Enter", region))).toBe("convert");
    expect(shortcutAction(keydown("Enter", button))).toBeNull();
    expect(shortcutAction(keydown("Enter", link))).toBeNull();
  });

  it("leaves the page alone while a modal is open, except Escape", () => {
    const modal = document.createElement("div");
    modal.setAttribute("aria-modal", "true");
    document.body.append(modal);
    expect(shortcutAction(keydown("s"))).toBeNull();
    expect(shortcutAction(keydown("?"))).toBeNull();
    expect(shortcutAction(keydown("Escape"))).toBe("dismiss");
  });

  it("lists every action in the sheet's table exactly once", () => {
    const actions = SHORTCUTS.flatMap((row) => row.actions);
    expect(new Set(actions).size).toBe(actions.length);
    expect(actions).toHaveLength(16);
  });
});

describe("useShortcut", () => {
  it("calls the owner and prevents the default", () => {
    const handler = vi.fn();
    renderHook(() => useShortcut("drawer-raw", handler));
    const event = new KeyboardEvent("keydown", { key: "r", bubbles: true, cancelable: true });
    window.dispatchEvent(event);
    expect(handler).toHaveBeenCalledTimes(1);
    expect(event.defaultPrevented).toBe(true);
  });

  it("keeps the default when the owner declines, and does nothing when disabled", () => {
    const declining = vi.fn(() => false);
    const disabled = vi.fn();
    renderHook(() => {
      useShortcut("filter", declining);
      useShortcut("help", disabled, false);
    });
    const slash = new KeyboardEvent("keydown", { key: "/", bubbles: true, cancelable: true });
    window.dispatchEvent(slash);
    expect(declining).toHaveBeenCalledTimes(1);
    expect(slash.defaultPrevented).toBe(false);
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "?", bubbles: true, cancelable: true }));
    expect(disabled).not.toHaveBeenCalled();
  });
});
