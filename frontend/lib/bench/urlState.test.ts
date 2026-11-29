import { describe, expect, it } from "vitest";
import { benchHref, expandedStage, parseStage, withParams } from "./urlState";

describe("bench URL state (redesign §6)", () => {
  it("parses ?stage= strictly: 1–5 expand a row, 0 folds all, anything else follows the pipeline", () => {
    expect(parseStage(null)).toBeNull();
    expect(parseStage("3")).toBe(3);
    expect(parseStage("0")).toBe(0);
    expect(parseStage("6")).toBeNull();
    expect(parseStage("2x")).toBeNull();
    expect(parseStage("")).toBeNull();
  });

  it("patches the query and keeps every other param (the drawer survives a stage change)", () => {
    expect(withParams("drawer=raw", { stage: "2" })).toBe("?drawer=raw&stage=2");
    expect(withParams("drawer=raw&stage=2", { stage: null })).toBe("?drawer=raw");
    expect(withParams("", { stage: null })).toBe("");
  });

  it("builds bench links", () => {
    expect(benchHref("abc")).toBe("/f/abc");
    expect(benchHref("abc", { stage: 3 })).toBe("/f/abc?stage=3");
    expect(benchHref("abc", { job: "j 1" })).toBe("/f/abc?job=j+1");
  });

  it("expands the override when present, else the derived current stage", () => {
    expect(expandedStage(null, 4)).toBe(4);
    expect(expandedStage(2, 4)).toBe(2);
    expect(expandedStage(0, 4)).toBeNull();
  });
});
