"use client";

import dynamic from "next/dynamic";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Atom, ChartLine, FileCode, ScrollText, X, type LucideIcon } from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { Icon } from "@/components/ui/Icon";
import { IconButton } from "@/components/ui/IconButton";
import { Sheet } from "@/components/ui/Sheet";
import { ProvenanceDrawer } from "./ProvenanceDrawer";
import { RawDrawer } from "./RawDrawer";
import {
  DRAWER_DEFAULT_WIDTH,
  DRAWER_MAX_WIDTH,
  DRAWER_MIN_WIDTH,
  DRAWER_TABS,
  DRAWER_WIDTH_STEP,
  clampWidth,
  conversionIdFrom,
  drawerLabel,
  parseDrawer,
  readStoredDrawer,
  writeStoredDrawer,
  type DrawerTab,
} from "@/lib/drawers/drawerState";
import { isEditableTarget, useShortcut } from "@/lib/shortcuts";

/**
 * The bench's right-hand drawers (redesign §4, §6, §7): a vertical tab strip on the far right and at
 * most one open drawer beside it. It replaces the old Inspector column.
 *
 * - **The URL is the source of truth.** `?drawer=structure|raw|provenance|analysis` names the open
 *   drawer, so a link or a reload reopens it. Opening and closing go through `router.replace`, so
 *   they do not pile up history entries.
 * - **sessionStorage remembers, per file**, the last tab and the width (`xtalate.drawer.<file_id>`).
 *   It is written when a drawer opens or closes and when a resize ends. It is read when the route
 *   changes and the URL names no drawer. A closed drawer is stored as `tab: null`, so closing sticks.
 * - **At 1024 px and wider** the open drawer is one `complementary` landmark labelled by its tab.
 *   Its left edge is a `separator` that resizes it from 320 to 720 px, by pointer drag or by arrow
 *   keys (16 px a press; Home and End jump to the ends). Its close button returns focus to the tab.
 * - **Below 1024 px** the open drawer is a full-width `Sheet` with the same tabs across its top.
 *
 * The four bodies (S4): Structure (the Mol* viewer, with Output/Compare on a report route), Raw
 * (what this browser kept of the upload, D308), Provenance (the record's or the Discovery
 * Report's), and Analysis (moved from its page). Structure and Analysis load through
 * `next/dynamic`, so opening the bench never pays for Mol*.
 */

const TAB_ICONS: Record<DrawerTab, LucideIcon> = {
  structure: Atom,
  raw: FileCode,
  provenance: ScrollText,
  analysis: ChartLine,
};

const DESKTOP_QUERY = "(min-width: 1024px)";
const PANEL_ID = "drawer-panel";

function subscribeDesktop(onChange: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return () => {};
  const query = window.matchMedia(DESKTOP_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function desktopSnapshot(): boolean {
  return typeof window.matchMedia === "function" ? window.matchMedia(DESKTOP_QUERY).matches : true;
}

/** The server renders the desktop layout; the client corrects it on hydration. */
function desktopServerSnapshot(): boolean {
  return true;
}

function railTabId(tab: DrawerTab): string {
  return `drawer-tab-${tab}`;
}

function sheetTabId(tab: DrawerTab): string {
  return `drawer-sheet-tab-${tab}`;
}

const TAB_BASE =
  "inline-flex items-center gap-2 rounded px-2 py-2 text-sm text-muted transition-colors " +
  "hover:bg-raised hover:text-strong " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent " +
  "focus-visible:ring-offset-2 focus-visible:ring-offset-surface " +
  "aria-selected:bg-well aria-selected:text-strong";

/** Arrow-key movement inside a tablist; returns the tab to focus, or `null` for other keys. */
function nextTab(current: DrawerTab, key: string, forward: string, back: string): DrawerTab | null {
  const ids = DRAWER_TABS.map((t) => t.id);
  const at = ids.indexOf(current);
  if (key === forward) return ids[(at + 1) % ids.length];
  if (key === back) return ids[(at - 1 + ids.length) % ids.length];
  if (key === "Home") return ids[0];
  if (key === "End") return ids[ids.length - 1];
  return null;
}

export function DrawerHost({ fileId }: { fileId: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const openTab = parseDrawer(searchParams.get("drawer"));
  const isDesktop = useSyncExternalStore(subscribeDesktop, desktopSnapshot, desktopServerSnapshot);

  const [width, setWidth] = useState(DRAWER_DEFAULT_WIDTH);
  const widthRef = useRef(width);
  useEffect(() => {
    widthRef.current = width;
  });

  const railTabs = useRef<Partial<Record<DrawerTab, HTMLButtonElement | null>>>({});
  const sheetTabs = useRef<Partial<Record<DrawerTab, HTMLButtonElement | null>>>({});
  /** The rail tab of the drawer most recently opened: where focus returns when it closes. */
  const returnFocusRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (openTab) returnFocusRef.current = railTabs.current[openTab] ?? null;
  }, [openTab]);

  const replaceDrawer = useCallback(
    (tab: DrawerTab | null) => {
      const params = new URLSearchParams(searchParams.toString());
      if (tab) params.set("drawer", tab);
      else params.delete("drawer");
      // `?compare=1` is the Structure drawer's mode; it means nothing once that drawer is not open.
      if (tab !== "structure") params.delete("compare");
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  // Restore this file's remembered drawer when the route changes and the URL names none. Keyed on
  // the pathname so a remembered drawer also survives moving between this file's pages.
  const urlNamesDrawer = openTab !== null;
  useEffect(() => {
    const stored = readStoredDrawer(fileId);
    setWidth(stored?.width ?? DRAWER_DEFAULT_WIDTH);
    if (!urlNamesDrawer && stored?.tab) replaceDrawer(stored.tab);
    // Only a route change restores; opening or closing in place must not re-run this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fileId, pathname]);

  const open = useCallback(
    (tab: DrawerTab) => {
      writeStoredDrawer(fileId, { tab, width: widthRef.current });
      replaceDrawer(tab);
    },
    [fileId, replaceDrawer],
  );

  const close = useCallback(() => {
    writeStoredDrawer(fileId, { tab: null, width: widthRef.current });
    replaceDrawer(null);
  }, [fileId, replaceDrawer]);

  const closeAndReturnFocus = useCallback(() => {
    const target = openTab ? railTabs.current[openTab] : null;
    close();
    target?.focus();
  }, [close, openTab]);

  const toggle = (tab: DrawerTab) => (tab === openTab ? close() : open(tab));

  // `s` / `r` / `p` / `a` toggle a drawer and Escape closes the open one from anywhere on the page
  // (redesign §10). Escape inside the drawer is already handled on the aside; below 1024 px the
  // drawer is a modal `Sheet`, which owns its own Escape, as does any other modal that is open.
  useShortcut("drawer-structure", () => toggle("structure"));
  useShortcut("drawer-raw", () => toggle("raw"));
  useShortcut("drawer-provenance", () => toggle("provenance"));
  useShortcut("drawer-analysis", () => toggle("analysis"));
  useShortcut(
    "dismiss",
    (e) => {
      if (isEditableTarget(e.target) || document.querySelector('[aria-modal="true"]')) return false;
      closeAndReturnFocus();
    },
    openTab !== null && isDesktop,
  );

  const commitWidth = useCallback(
    (next: number) => {
      const clamped = clampWidth(next);
      setWidth(clamped);
      writeStoredDrawer(fileId, { tab: openTab, width: clamped });
    },
    [fileId, openTab],
  );

  // --- the resize handle -----------------------------------------------------------------------
  const drag = useRef<{ startX: number; startWidth: number } | null>(null);

  const onHandlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    drag.current = { startX: e.clientX, startWidth: width };
  };
  const onHandlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    // The drawer sits on the right, so dragging its left edge leftwards widens it.
    setWidth(clampWidth(drag.current.startWidth + (drag.current.startX - e.clientX)));
  };
  const onHandlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    const { startX, startWidth } = drag.current;
    drag.current = null;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    commitWidth(startWidth + (startX - e.clientX));
  };
  const onHandleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    let next: number | null = null;
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = width + DRAWER_WIDTH_STEP;
    else if (e.key === "ArrowRight" || e.key === "ArrowDown") next = width - DRAWER_WIDTH_STEP;
    else if (e.key === "Home") next = DRAWER_MIN_WIDTH;
    else if (e.key === "End") next = DRAWER_MAX_WIDTH;
    if (next === null) return;
    e.preventDefault();
    commitWidth(next);
  };

  // --- the tab strips --------------------------------------------------------------------------
  const focusable = openTab ?? DRAWER_TABS[0].id;

  const onRailKeyDown = (e: KeyboardEvent<HTMLButtonElement>, tab: DrawerTab) => {
    const target = nextTab(tab, e.key, "ArrowDown", "ArrowUp");
    if (!target) return;
    e.preventDefault();
    railTabs.current[target]?.focus();
  };
  const onSheetKeyDown = (e: KeyboardEvent<HTMLButtonElement>, tab: DrawerTab) => {
    const target = nextTab(tab, e.key, "ArrowRight", "ArrowLeft");
    if (!target) return;
    e.preventDefault();
    sheetTabs.current[target]?.focus();
  };

  const label = openTab ? drawerLabel(openTab) : "";

  return (
    <div className="flex h-full min-h-0 print:!hidden">
      {openTab && isDesktop ? (
        <aside
          id={PANEL_ID}
          role="complementary"
          aria-labelledby={railTabId(openTab)}
          style={{ width }}
          className="relative flex h-full min-h-0 shrink-0 flex-col border-l border-wb-hairline bg-wb-panel"
          onKeyDown={(e) => {
            // A modal opened from inside a drawer (the Structure viewer's expand overlay) owns its
            // own Escape: React bubbles that keydown up to here, and closing the drawer with it
            // would unmount the very viewer the reader just collapsed back into.
            if (e.key === "Escape" && !(e.target as HTMLElement).closest('[aria-modal="true"]')) {
              e.stopPropagation();
              closeAndReturnFocus();
            }
          }}
        >
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label={`Resize ${label} drawer`}
            aria-controls={PANEL_ID}
            aria-valuenow={width}
            aria-valuemin={DRAWER_MIN_WIDTH}
            aria-valuemax={DRAWER_MAX_WIDTH}
            tabIndex={0}
            onKeyDown={onHandleKeyDown}
            onPointerDown={onHandlePointerDown}
            onPointerMove={onHandlePointerMove}
            onPointerUp={onHandlePointerUp}
            onPointerCancel={onHandlePointerUp}
            className="absolute inset-y-0 -left-1 z-10 w-2 cursor-col-resize touch-none before:absolute before:inset-y-0 before:left-1/2 before:-translate-x-1/2 before:w-0.5 before:content-[''] hover:before:bg-accent focus-visible:outline-none focus-visible:before:bg-accent"
          />
          <header className="flex items-center justify-between gap-4 border-b border-wb-hairline px-4 py-3">
            <h2 className="text-sm font-semibold text-strong">{label}</h2>
            <IconButton icon={X} label={`Close ${label}`} onClick={closeAndReturnFocus} />
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            <DrawerBody tab={openTab} fileId={fileId} />
          </div>
        </aside>
      ) : null}

      <div
        role="tablist"
        aria-label="Drawers"
        aria-orientation="vertical"
        className="flex shrink-0 flex-col gap-1 border-l border-wb-hairline bg-wb-panel p-1"
      >
        {DRAWER_TABS.map(({ id, label: tabLabel }) => (
          <button
            key={id}
            ref={(el) => {
              railTabs.current[id] = el;
            }}
            id={railTabId(id)}
            type="button"
            role="tab"
            aria-selected={id === openTab}
            aria-controls={id === openTab && isDesktop ? PANEL_ID : undefined}
            tabIndex={id === focusable ? 0 : -1}
            title={tabLabel}
            onClick={() => toggle(id)}
            onKeyDown={(e) => onRailKeyDown(e, id)}
            className={TAB_BASE}
          >
            <Icon icon={TAB_ICONS[id]} />
            <span className="sr-only lg:not-sr-only">{tabLabel}</span>
          </button>
        ))}
      </div>

      {!isDesktop ? (
        <Sheet
          open={openTab !== null}
          onClose={close}
          title={label}
          returnFocusRef={returnFocusRef}
        >
          <div role="tablist" aria-label="Drawers" className="mb-4 flex flex-wrap gap-1">
            {DRAWER_TABS.map(({ id, label: tabLabel }) => (
              <button
                key={id}
                ref={(el) => {
                  sheetTabs.current[id] = el;
                }}
                id={sheetTabId(id)}
                type="button"
                role="tab"
                aria-selected={id === openTab}
                aria-controls={id === openTab ? `${PANEL_ID}-sheet` : undefined}
                tabIndex={id === focusable ? 0 : -1}
                onClick={() => (id === openTab ? undefined : open(id))}
                onKeyDown={(e) => onSheetKeyDown(e, id)}
                className={TAB_BASE}
              >
                <Icon icon={TAB_ICONS[id]} />
                <span>{tabLabel}</span>
              </button>
            ))}
          </div>
          {openTab ? (
            <div id={`${PANEL_ID}-sheet`} role="tabpanel" aria-labelledby={sheetTabId(openTab)}>
              <DrawerBody tab={openTab} fileId={fileId} />
            </div>
          ) : null}
        </Sheet>
      ) : null}
    </div>
  );
}

/** The placeholder bodies (D305): honest about what is and is not here yet. */
// The Structure and Analysis bodies load only when their drawer opens: Structure pulls the Mol*
// viewer and Analysis the plugin roster, and neither belongs in the bench's first paint (S4).
const StructureDrawer = dynamic(() => import("./StructureDrawer"), { ssr: false, loading: DrawerLoading });
const AnalysisDrawer = dynamic(() => import("./AnalysisDrawer"), { ssr: false, loading: DrawerLoading });

function DrawerLoading() {
  return (
    <p role="status" className="text-sm text-muted">
      Loading…
    </p>
  );
}

function DrawerBody({ tab, fileId }: { tab: DrawerTab; fileId: string }) {
  const conversionId = conversionIdFrom(usePathname());
  switch (tab) {
    case "structure":
      return <StructureDrawer fileId={fileId} conversionId={conversionId} />;
    case "analysis":
      return <AnalysisDrawer fileId={fileId} />;
    case "raw":
      return <RawDrawer fileId={fileId} />;
    case "provenance":
      return <ProvenanceDrawer fileId={fileId} conversionId={conversionId} />;
  }
}
