"use client";

import { useSyncExternalStore } from "react";

/**
 * The rail's batch selection (pipeline bench S5, D309; redesign §8): the files a reader has ticked
 * in the Sources rail. Two or more ticked files switch a bench's stage 3 into batch mode.
 *
 * One module-level store shared by the rail and the bench (they live in different branches of the
 * shell, and a context provider for one list of ids is more machinery than the list). It is kept in
 * `sessionStorage`, so a reload keeps the selection but a new tab starts empty: a selection is a
 * choice in progress, not a preference. Every storage touch is wrapped, so blocked storage only
 * means the selection does not survive a reload.
 */

const KEY = "xtalate-batch-selection";
const EMPTY: readonly string[] = Object.freeze([]);

let current: readonly string[] | null = null;
const listeners = new Set<() => void>();

function load(): readonly string[] {
  if (typeof window === "undefined") return EMPTY;
  try {
    const raw = window.sessionStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.every((v) => typeof v === "string") ? parsed : EMPTY;
  } catch {
    return EMPTY;
  }
}

function snapshot(): readonly string[] {
  if (current === null) current = load();
  return current;
}

function set(next: readonly string[]): void {
  current = next;
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Blocked storage: the selection still works for this page, it just won't survive a reload.
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Tick or untick one file. Order is the order ticked, which is the batch's manifest order. */
export function toggleSelected(fileId: string): void {
  const ids = snapshot();
  set(ids.includes(fileId) ? ids.filter((id) => id !== fileId) : [...ids, fileId]);
}

export function clearSelection(): void {
  set(EMPTY);
}

/** The ticked file ids, live. The server snapshot is empty, so SSR never shows a stale tick. */
export function useBatchSelection(): readonly string[] {
  return useSyncExternalStore(subscribe, snapshot, () => EMPTY);
}

/** Test seam: forget the in-memory copy so the next read goes back to storage. */
export function resetSelectionForTests(): void {
  current = null;
}
