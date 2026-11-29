/**
 * Pure drawer state for the bench's right-hand `DrawerHost` (redesign §6, §7).
 *
 * The URL (`?drawer=structure|raw|provenance|analysis`) is the source of truth for which drawer is
 * open; sessionStorage remembers, per file, the last open tab and the drawer width so a revisit
 * restores them when the URL says nothing. Every storage access is wrapped: a blocked or absent
 * sessionStorage (private mode, SSR) degrades to the defaults and never breaks a render.
 */

export const DRAWER_TABS = [
  { id: "structure", label: "Structure" },
  { id: "raw", label: "Raw" },
  { id: "provenance", label: "Provenance" },
  { id: "analysis", label: "Analysis" },
] as const;

export type DrawerTab = (typeof DRAWER_TABS)[number]["id"];

export const DRAWER_MIN_WIDTH = 320;
export const DRAWER_MAX_WIDTH = 720;
export const DRAWER_DEFAULT_WIDTH = 400;
/** One arrow-key press on the resize handle. */
export const DRAWER_WIDTH_STEP = 16;

const TAB_IDS: ReadonlySet<string> = new Set(DRAWER_TABS.map((t) => t.id));

/** A `?drawer=` value, or `null` when it is absent or not one of the four drawers. */
export function parseDrawer(value: string | null | undefined): DrawerTab | null {
  return value && TAB_IDS.has(value) ? (value as DrawerTab) : null;
}

export function drawerLabel(tab: DrawerTab): string {
  return DRAWER_TABS.find((t) => t.id === tab)?.label ?? tab;
}

/** Clamp a width into the drawer's 320–720 px range; a non-finite width falls back to the default. */
export function clampWidth(width: number): number {
  if (!Number.isFinite(width)) return DRAWER_DEFAULT_WIDTH;
  return Math.min(DRAWER_MAX_WIDTH, Math.max(DRAWER_MIN_WIDTH, Math.round(width)));
}

export interface StoredDrawer {
  /** The open tab when last written; `null` once the drawer was closed. */
  tab: DrawerTab | null;
  width: number;
}

export function drawerStorageKey(fileId: string): string {
  return `xtalate.drawer.${fileId}`;
}

/** The remembered drawer for a file, validated; `null` when nothing usable is stored. */
export function readStoredDrawer(fileId: string): StoredDrawer | null {
  if (typeof window === "undefined") return null;
  let raw: string | null;
  try {
    raw = window.sessionStorage.getItem(drawerStorageKey(fileId));
  } catch {
    return null;
  }
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return null;
    const { tab, width } = parsed as { tab?: unknown; width?: unknown };
    return {
      tab: typeof tab === "string" ? parseDrawer(tab) : null,
      width: clampWidth(typeof width === "number" ? width : DRAWER_DEFAULT_WIDTH),
    };
  } catch {
    return null;
  }
}

/** Best-effort write; a blocked sessionStorage is swallowed. */
export function writeStoredDrawer(fileId: string, value: StoredDrawer): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      drawerStorageKey(fileId),
      JSON.stringify({ tab: value.tab, width: clampWidth(value.width) }),
    );
  } catch {
    // Storage blocked or full: the drawer still works, it just is not remembered.
  }
}

/**
 * The conversion a drawer should describe: the one the report route names (`/f/<id>/report/<cid>`),
 * else `null`. The bench's live `?job=` is not a record yet, so it gives the drawers no conversion.
 */
export function conversionIdFrom(pathname: string | null | undefined): string | null {
  const match = /^\/f\/[^/?#]+\/report\/([^/?#]+)/.exec(pathname ?? "");
  return match ? decodeURIComponent(match[1]) : null;
}
