"use client";

import { useSyncExternalStore } from "react";
import { readJson, writeJson } from "@/lib/prefs/storage";

/**
 * The batches this browser started (pipeline bench S5, D309; redesign §8).
 *
 * The service has no listing of batch jobs: `/v1/history` is one row per conversion, and a batch
 * parent is a job, not a conversion. So the rail's "Batch · N → FMT" groups and the history page's
 * batch rows come from a short localStorage list written when this UI submits a batch. A batch
 * started elsewhere (the API, another browser) is not listed, and the pages that show this list
 * say so. Each entry holds only the ids and the shared options, never a report: the job envelope
 * stays the one source of the tallies.
 */

export interface RememberedBatch {
  job_id: string;
  file_ids: string[];
  target_format_id: string;
  target_format_name: string;
  mode: "permissive" | "strict";
  created_at: string;
}

export const BATCHES_STORAGE_KEY = "batches";
export const MAX_BATCHES = 8;

function isBatch(v: unknown): v is RememberedBatch {
  if (typeof v !== "object" || v === null) return false;
  const b = v as Record<string, unknown>;
  return (
    typeof b.job_id === "string" &&
    Array.isArray(b.file_ids) &&
    b.file_ids.every((id) => typeof id === "string") &&
    typeof b.target_format_id === "string" &&
    typeof b.target_format_name === "string" &&
    (b.mode === "permissive" || b.mode === "strict") &&
    typeof b.created_at === "string"
  );
}

function isBatchList(v: unknown): v is RememberedBatch[] {
  return Array.isArray(v) && v.every(isBatch);
}

const EMPTY: RememberedBatch[] = [];
let current: RememberedBatch[] | null = null;
const listeners = new Set<() => void>();

function snapshot(): RememberedBatch[] {
  if (current === null) current = readJson<RememberedBatch[]>(BATCHES_STORAGE_KEY, isBatchList, EMPTY);
  return current;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The remembered batches, newest first. Never throws. */
export function listBatches(): RememberedBatch[] {
  return snapshot();
}

/** One remembered batch by its parent job id, if this browser started it. */
export function findBatch(jobId: string): RememberedBatch | null {
  return snapshot().find((b) => b.job_id === jobId) ?? null;
}

/** Remember a batch this UI just submitted. Returns whether the write landed. */
export function rememberBatch(entry: RememberedBatch): boolean {
  const next = [entry, ...snapshot().filter((b) => b.job_id !== entry.job_id)].slice(0, MAX_BATCHES);
  current = next;
  for (const listener of listeners) listener();
  return writeJson(BATCHES_STORAGE_KEY, next);
}

export function useRememberedBatches(): RememberedBatch[] {
  return useSyncExternalStore(subscribe, snapshot, () => EMPTY);
}

/** Test seam: forget the in-memory copy so the next read goes back to storage. */
export function resetBatchesForTests(): void {
  current = null;
}
