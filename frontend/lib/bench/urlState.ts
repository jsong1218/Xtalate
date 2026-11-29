"use client";

import { useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { StageId } from "./deriveStageState";

/**
 * The bench's URL contract (pipeline bench S2, D306; redesign §6).
 *
 * The query string is the source of truth for what is open on `/f/[file_id]`:
 *
 * - `job`: the conversion this bench is showing. Submitting a conversion pushes `?job=`; the
 *   ledger derives stages 4 and 5 from that job.
 * - `stage`: which stage row is expanded, `1`–`5`. Absent means "the derived current stage".
 *   `0` means every row is folded, so a reader can close the current stage like any disclosure.
 * - `drawer`: owned by `DrawerHost` (S1), preserved here on every write.
 *
 * Writes use `router.replace` with `scroll: false`: expanding a row is not a navigation, so it
 * must not add a history entry or jump the page.
 */

/** Parse `?stage=`: a stage id, `0` for "all folded", or `null` for "follow the pipeline". */
export function parseStage(raw: string | null): StageId | 0 | null {
  if (raw === null) return null;
  if (!/^[0-5]$/.test(raw)) return null;
  return Number(raw) as StageId | 0;
}

/** A copy of `search` with each patch key set, or removed when its value is `null`. */
export function withParams(search: string, patch: Record<string, string | null>): string {
  const params = new URLSearchParams(search);
  for (const [key, value] of Object.entries(patch)) {
    if (value === null) params.delete(key);
    else params.set(key, value);
  }
  const query = params.toString();
  return query ? `?${query}` : "";
}

/** The bench URL for a file, optionally on a job, an expanded stage, or an open drawer. */
export function benchHref(
  fileId: string,
  opts: { job?: string | null; stage?: StageId | null; drawer?: string | null } = {},
): string {
  const query = withParams("", {
    job: opts.job ?? null,
    stage: opts.stage ? String(opts.stage) : null,
    drawer: opts.drawer ?? null,
  });
  return `/f/${encodeURIComponent(fileId)}${query}`;
}

export interface BenchUrl {
  /** The `?stage=` override, or `null` to follow the derived current stage. */
  stage: StageId | 0 | null;
  /** The job this bench shows, or `null` before a conversion is submitted. */
  job: string | null;
  /** Expand one stage (or fold every row with `0`), keeping every other query param. */
  setStage: (stage: StageId | 0) => void;
}

export function useBenchUrl(): BenchUrl {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const stage = parseStage(searchParams.get("stage"));
  const job = searchParams.get("job");
  const setStage = useCallback(
    (next: StageId | 0) => {
      const query = withParams(searchParams.toString(), { stage: String(next) });
      router.replace(`${pathname}${query}`, { scroll: false });
    },
    [router, pathname, searchParams],
  );
  return { stage, job, setStage };
}

/** Which stage row is expanded: the URL override when there is one, else the current stage. */
export function expandedStage(override: StageId | 0 | null, current: StageId): StageId | null {
  if (override === null) return current;
  return override === 0 ? null : override;
}
