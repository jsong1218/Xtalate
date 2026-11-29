"use client";

import { useRef, useState } from "react";
import { Kbd } from "@/components/ui/Kbd";
import { Sheet } from "@/components/ui/Sheet";
import { SHORTCUTS, useShortcut } from "@/lib/shortcuts";

/**
 * The `?` shortcut sheet (pipeline bench S6, D310; redesign §10). It renders the same table the key
 * handler reads (`lib/shortcuts.ts`), so what it lists is exactly what the keys do. Opened by `?`
 * from anywhere outside a field, or by its StatusBar trigger; closed by Escape or its close button,
 * which return focus to where it was.
 */
export function ShortcutSheet() {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  useShortcut("help", () => setOpen(true), !open);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        data-testid="shortcut-sheet-trigger"
        className="hidden shrink-0 items-center gap-1 rounded-sm text-faint hover:text-body focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:inline-flex"
      >
        <Kbd>?</Kbd>
        <span>shortcuts</span>
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Keyboard shortcuts" returnFocusRef={triggerRef}>
        <p className="mb-4 text-sm text-muted">
          Single keys do nothing while you are typing in a field.
        </p>
        <table className="w-full text-sm">
          <caption className="sr-only">Keyboard shortcuts</caption>
          <thead>
            <tr className="border-b border-line text-left text-xs text-muted">
              <th scope="col" className="py-2 pr-4 font-medium">
                Keys
              </th>
              <th scope="col" className="py-2 font-medium">
                Action
              </th>
            </tr>
          </thead>
          <tbody>
            {SHORTCUTS.map((row) => (
              <tr key={row.description} className="border-b border-line align-top">
                <td className="whitespace-nowrap py-2 pr-4">
                  <span className="inline-flex flex-wrap gap-1">
                    {row.keys.map((key) => (
                      <Kbd key={key}>{key}</Kbd>
                    ))}
                  </span>
                </td>
                <td className="py-2 text-body">{row.description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Sheet>
    </>
  );
}
