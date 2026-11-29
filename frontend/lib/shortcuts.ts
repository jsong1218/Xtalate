"use client";

import { useEffect, useRef } from "react";

/**
 * The bench's keyboard shortcuts (pipeline bench S6, D310; redesign §10) — one table, read both by
 * the key matcher below and by the `?` shortcut sheet, so the sheet can never advertise a key the
 * handler does not honour or miss one it does.
 *
 * Each action has exactly one owner, which subscribes with `useShortcut`: the ledger owns the stage
 * keys, the rail owns `j`/`k`, the drawer host owns the drawer letters and Escape, the target picker
 * owns Enter, the report toolbar owns `/`, the palette trigger owns ⌘K, and the sheet owns `?`. A
 * key whose owner is not on the page (the drawer letters on `/history`) simply does nothing.
 *
 * Every single-key shortcut is suppressed while focus is in an input, textarea, select or
 * contenteditable, so typing never triggers one, and while a modal (the palette, a sheet, the
 * viewer's expand overlay) is open, so a key never acts on the page behind it. Enter is narrower
 * still: it runs only from a non-interactive focus position, so it never doubles a focused button's
 * or link's own activation.
 */

export type ShortcutAction =
  | "stage-1"
  | "stage-2"
  | "stage-3"
  | "stage-4"
  | "stage-5"
  | "file-next"
  | "file-prev"
  | "drawer-structure"
  | "drawer-raw"
  | "drawer-provenance"
  | "drawer-analysis"
  | "convert"
  | "filter"
  | "help"
  | "palette"
  | "dismiss";

export interface ShortcutRow {
  /** The keys as the sheet shows them, each one a `<kbd>`. */
  keys: readonly string[];
  /** What the keys do, in the sheet's words. */
  description: string;
  /** The actions these keys fire, in `keys` order where there is one per key. */
  actions: readonly ShortcutAction[];
}

export const SHORTCUTS: readonly ShortcutRow[] = [
  {
    keys: ["1", "2", "3", "4", "5"],
    description: "Expand that stage",
    actions: ["stage-1", "stage-2", "stage-3", "stage-4", "stage-5"],
  },
  { keys: ["j", "k"], description: "Next or previous file in the rail", actions: ["file-next", "file-prev"] },
  {
    keys: ["s", "r", "p", "a"],
    description: "Toggle the Structure, Raw, Provenance or Analysis drawer",
    actions: ["drawer-structure", "drawer-raw", "drawer-provenance", "drawer-analysis"],
  },
  { keys: ["Enter"], description: "On stage 3, continue to the confirm step, then run the conversion", actions: ["convert"] },
  { keys: ["/"], description: "Focus the field-table filter", actions: ["filter"] },
  { keys: ["?"], description: "Open this shortcut sheet", actions: ["help"] },
  { keys: ["⌘K", "Ctrl K"], description: "Open the command palette", actions: ["palette"] },
  { keys: ["Esc"], description: "Close the open drawer or sheet", actions: ["dismiss"] },
];

const SINGLE_KEYS: Readonly<Record<string, ShortcutAction>> = {
  "1": "stage-1",
  "2": "stage-2",
  "3": "stage-3",
  "4": "stage-4",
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

/** True when keystrokes there are text entry: an input, textarea, select or contenteditable. */
export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT" ||
    target.isContentEditable
  );
}

const INTERACTIVE =
  'a[href], button, input, select, textarea, summary, [contenteditable="true"], [role="button"], [role="link"], [role="tab"], [role="option"], [role="menuitem"], [role="radio"], [role="checkbox"], [role="switch"]';

/** True when Enter there already means something: a control, a link, a field. */
function isInteractiveTarget(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest(INTERACTIVE) !== null;
}

/** True while a modal dialog (the palette, a sheet, the viewer overlay) is in the document. */
function modalOpen(doc: Document | undefined): boolean {
  return doc?.querySelector('[aria-modal="true"]') != null;
}

/**
 * The action a keydown fires, or `null` when it fires none. Pure over the event and the document,
 * so the vitest can drive it with synthetic events.
 */
export function shortcutAction(event: KeyboardEvent): ShortcutAction | null {
  const mod = event.metaKey || event.ctrlKey;
  if (mod && !event.altKey && event.key.toLowerCase() === "k") {
    return isEditableTarget(event.target) ? null : "palette";
  }
  if (event.key === "Escape") return "dismiss";
  if (mod || event.altKey) return null;
  if (isEditableTarget(event.target)) return null;
  if (modalOpen(typeof document === "undefined" ? undefined : document)) return null;
  if (event.key === "Enter") {
    return event.shiftKey || isInteractiveTarget(event.target) ? null : "convert";
  }
  return SINGLE_KEYS[event.key] ?? null;
}

/**
 * Subscribe `handler` to one action while `enabled`. The handler returns `false` to decline (the key
 * then keeps its default); anything else marks it handled and prevents the default, so `/` never
 * types a slash and ⌘K never reaches the browser.
 */
export function useShortcut(
  action: ShortcutAction,
  handler: (event: KeyboardEvent) => boolean | void,
  enabled = true,
): void {
  // The latest handler, without re-subscribing on every render.
  const handlerRef = useRef(handler);
  useEffect(() => {
    handlerRef.current = handler;
  });
  useEffect(() => {
    if (!enabled) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented) return;
      if (shortcutAction(event) !== action) return;
      if (handlerRef.current(event) === false) return;
      event.preventDefault();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [action, enabled]);
}
