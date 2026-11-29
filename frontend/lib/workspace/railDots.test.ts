import { describe, expect, it } from "vitest";
import type { HistoryItem } from "@/lib/history/status";
import { newestByFile, railStageDots } from "./railDots";

describe("railStageDots", () => {
  it("claims only the upload for a file known from recents alone", () => {
    expect(railStageDots(undefined)).toEqual({
      marks: ["done", "none", "none", "none", "none"],
      label: "Uploaded",
    });
  });

  it("marks every stage done for a clean conversion", () => {
    const dots = railStageDots({ conversion_status: "completed", validation_status: "passed" });
    expect(dots.marks).toEqual(["done", "done", "done", "done", "done"]);
    expect(dots.label).toBe("Converted");
  });

  it("marks the report stage failed for a refusal or a failed validation", () => {
    expect(railStageDots({ conversion_status: "refused", validation_status: null }).marks[4]).toBe(
      "failed",
    );
    const failed = railStageDots({ conversion_status: "completed", validation_status: "failed" });
    expect(failed.marks[4]).toBe("failed");
    expect(failed.label).toBe("Validation failed");
  });

  it("asserts nothing past the upload for an unrecognised status", () => {
    const dots = railStageDots({
      conversion_status: "mystery" as HistoryItem["conversion_status"],
      validation_status: null,
    });
    expect(dots.marks).toEqual(["done", "none", "none", "none", "none"]);
    expect(dots.label).toBe("Unknown");
  });
});

describe("newestByFile", () => {
  it("keeps the first (newest) row per live file id and skips expired ones", () => {
    const rows = [
      { file_id: "a", conversion_id: "c3" },
      { file_id: null, conversion_id: "c2" },
      { file_id: "a", conversion_id: "c1" },
      { file_id: "b", conversion_id: "c0" },
    ] as unknown as HistoryItem[];
    const map = newestByFile(rows);
    expect(map.get("a")?.conversion_id).toBe("c3");
    expect(map.get("b")?.conversion_id).toBe("c0");
    expect(map.size).toBe(2);
  });
});
