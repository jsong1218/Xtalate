import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { findBatch, listBatches, MAX_BATCHES, rememberBatch, resetBatchesForTests, useRememberedBatches } from "./remembered";
import { clearSelection, resetSelectionForTests, toggleSelected, useBatchSelection } from "./selection";

/** Pipeline bench S5 (D309): the selection (per tab) and the batches this browser started. */

beforeEach(() => {
  window.sessionStorage.clear();
  window.localStorage.clear();
  resetSelectionForTests();
  resetBatchesForTests();
});

function batch(n: number) {
  return {
    job_id: `job${n}`,
    file_ids: ["a", "b"],
    target_format_id: "cif",
    target_format_name: "CIF",
    mode: "permissive" as const,
    created_at: `2026-11-28T00:00:${String(n).padStart(2, "0")}Z`,
  };
}

describe("batch selection", () => {
  it("toggles files in and out, in the order they were ticked", () => {
    const { result } = renderHook(() => useBatchSelection());
    expect(result.current).toEqual([]);
    act(() => toggleSelected("f2"));
    act(() => toggleSelected("f1"));
    expect(result.current).toEqual(["f2", "f1"]);
    act(() => toggleSelected("f2"));
    expect(result.current).toEqual(["f1"]);
    act(() => clearSelection());
    expect(result.current).toEqual([]);
  });

  it("persists to sessionStorage for this tab", () => {
    toggleSelected("f1");
    expect(window.sessionStorage.getItem("xtalate-batch-selection")).toBe(JSON.stringify(["f1"]));
  });
});

describe("remembered batches", () => {
  it("keeps the newest first and finds one by job id", () => {
    rememberBatch(batch(1));
    rememberBatch(batch(2));
    expect(listBatches().map((b) => b.job_id)).toEqual(["job2", "job1"]);
    expect(findBatch("job1")?.target_format_name).toBe("CIF");
    expect(findBatch("nope")).toBeNull();
  });

  it("is bounded", () => {
    for (let i = 0; i < MAX_BATCHES + 3; i++) rememberBatch(batch(i));
    expect(listBatches()).toHaveLength(MAX_BATCHES);
  });

  it("notifies subscribers", () => {
    const { result } = renderHook(() => useRememberedBatches());
    expect(result.current).toEqual([]);
    act(() => {
      rememberBatch(batch(1));
    });
    expect(result.current.map((b) => b.job_id)).toEqual(["job1"]);
  });
});
