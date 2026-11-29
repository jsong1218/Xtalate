"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode, type RefObject } from "react";
import { IconButton } from "./IconButton";

/**
 * A modal sheet (redesign §7, §9): the full-width form the drawers take under 1024 px and the `?`
 * shortcut sheet. `role="dialog"` + `aria-modal`, named by its title; focus moves to the panel on
 * open, Tab and Shift+Tab stay inside it, and focus returns to the previously focused element on
 * close (or to `returnFocusRef` when that element has left the document, as it does when a sheet
 * was opened from the URL rather than a click). Escape and the close button both call `onClose`;
 * with sheets stacked, Escape closes only the topmost. Mounted only while open, and the backdrop
 * swallows pointer events behind it.
 */
export interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  side?: "right" | "bottom";
  children: ReactNode;
  className?: string;
  /** Where focus goes on close when the element focused at open is gone or was `<body>`. */
  returnFocusRef?: RefObject<HTMLElement | null>;
}

/** Open sheets, oldest first; only the last one answers Escape. */
const openSheets: symbol[] = [];

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function Sheet({
  open,
  onClose,
  title,
  side = "right",
  children,
  className,
  returnFocusRef,
}: SheetProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  // Latest onClose without making it an effect dependency: re-running the effect on a parent
  // re-render would steal focus from whatever control inside the panel the user is using. Updated
  // in an effect, not during render.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });
  const returnRef = useRef(returnFocusRef);
  useEffect(() => {
    returnRef.current = returnFocusRef;
  });

  useEffect(() => {
    if (!open) return;
    const token = Symbol("sheet");
    openSheets.push(token);
    const opener = document.activeElement;
    panelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || openSheets[openSheets.length - 1] !== token) return;
      e.stopPropagation();
      onCloseRef.current();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      const at = openSheets.indexOf(token);
      if (at !== -1) openSheets.splice(at, 1);
      if (opener instanceof HTMLElement && opener !== document.body && opener.isConnected) {
        opener.focus();
      } else {
        returnRef.current?.current?.focus();
      }
    };
  }, [open]);

  if (!open) return null;

  const placement =
    side === "right"
      ? "inset-y-0 right-0 w-full max-w-md border-l"
      : "inset-x-0 bottom-0 max-h-[80vh] border-t";

  // The focus trap: Tab from the last focusable wraps to the first, Shift+Tab from the first (or
  // from the panel itself) wraps to the last.
  const onPanelKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Tab" || !panelRef.current) return;
    const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
    if (items.length === 0) {
      e.preventDefault();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || active === panelRef.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return (
    <div className="fixed inset-0 z-50">
      <div aria-hidden="true" className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={onPanelKeyDown}
        className={`absolute ${placement} flex flex-col border-wb-hairline bg-wb-panel shadow-lg focus-visible:outline-none ${className ?? ""}`}
      >
        <header className="flex items-center justify-between gap-4 border-b border-wb-hairline px-4 py-3">
          <h2 id={titleId} className="text-sm font-semibold text-strong">
            {title}
          </h2>
          <IconButton icon={X} label={`Close ${title}`} onClick={onClose} />
        </header>
        <div className="min-h-0 flex-1 overflow-auto p-4">{children}</div>
      </div>
    </div>
  );
}
