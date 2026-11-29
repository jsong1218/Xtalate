import { describe, expect, it } from "vitest";
import { deriveStageState, recordedDecisions, type JobInput, type StageInput } from "./deriveStageState";
import type { JobEnvelope } from "@/lib/api/queries";
import { buildPreflightPreview } from "@/lib/preflight";
import { writableTargets, type CapabilitiesMap } from "@/lib/capabilities/types";
import type { ConversionRecord, ConversionReport, DiscoveryReport } from "@/lib/report/types";
import capabilitiesFixture from "@/lib/capabilities/__fixtures__/capabilities.json";
import extxyzDiscovery from "@/lib/discovery/__fixtures__/discovery.extxyz.json";
import jobCompleted from "@/components/__fixtures__/job.completed.json";
import jobAwaiting from "@/components/__fixtures__/job.awaiting_recovery.json";
import jobFailed from "@/components/__fixtures__/job.failed.json";
import jobExpired from "@/components/__fixtures__/job.expired.json";
import jobCancelled from "@/components/__fixtures__/job.cancelled.json";
import refusedRecord from "@/components/__fixtures__/conversion.record.refused.json";
import suppliedCellRecord from "@/components/__fixtures__/conversion.record.supplied-cell.json";

/**
 * The ledger's derived state (redesign §5): one fixture per pipeline moment, and the stage that
 * moment makes current. Real `inspect --json`, `capabilities --json` and job fixtures throughout.
 */

const discovery = extxyzDiscovery as unknown as DiscoveryReport;
const ready = { status: "ready", report: discovery } as const;
const poscar = writableTargets(capabilitiesFixture as unknown as CapabilitiesMap).find(
  (t) => t.format_id === "poscar",
)!;
const preview = buildPreflightPreview(discovery, poscar);
const job = (fixture: unknown): JobInput => ({ status: "ready", job: fixture as JobEnvelope });

function derive(partial: Partial<StageInput>) {
  return deriveStageState({ discovery: ready, preflight: null, job: { status: "none" }, ...partial });
}
const statuses = (state: ReturnType<typeof derive>) => state.stages.map((s) => s.status);

describe("deriveStageState (redesign §5)", () => {
  it("fresh upload: stage 1 is current while the file is inspected", () => {
    const state = derive({ discovery: { status: "loading" } });
    expect(state.current).toBe(1);
    expect(statuses(state)).toEqual(["current", "future", "future", "future", "future"]);
    expect(state.stages[0].summary).toBe("Inspecting this file…");
  });

  it("an unreadable file blocks stage 1 and names the error code", () => {
    const state = derive({ discovery: { status: "error", code: "UNKNOWN_FORMAT" } });
    expect(state.current).toBe(1);
    expect(state.stages[0].status).toBe("blocked");
    expect(state.stages[0].summary).toContain("UNKNOWN_FORMAT");
    expect(state.stages[0].tone).toBe("removed");
  });

  it("discovery done: source and contents are done, target is current", () => {
    const state = derive({});
    expect(state.current).toBe(3);
    expect(statuses(state)).toEqual(["done", "done", "current", "future", "future"]);
    expect(state.stages[0].summary).toBe("Detected Extended XYZ (90% confidence)");
    expect(state.stages[1].summary).toBe("8 of 16 fields present");
    expect(state.stages[2].summary).toBe("Choose a target format");
  });

  it("target chosen: stage 3's summary is the pre-flight's own counts", () => {
    const state = derive({ preflight: preview });
    expect(state.current).toBe(3);
    expect(state.stages[2].summary).toBe(
      `To VASP POSCAR: ${preview.carry.length} carry, ${preview.drop.length} drop`,
    );
    expect(state.stages[2].tone).toBe("removed");
  });

  it("queued or running: stage 4 is current and says the job is working", () => {
    for (const s of ["queued", "running"] as const) {
      const state = derive({ job: job({ ...jobCompleted, state: s, result: null }) });
      expect(state.current).toBe(4);
      expect(state.stages[2].status).toBe("done");
      expect(state.stages[3].status).toBe("current");
      expect(state.stages[3].summary).toBe(s === "queued" ? "Queued…" : "Converting…");
    }
  });

  it("awaiting_recovery: stage 4 is current and blocked on the reader's decisions", () => {
    const state = derive({ job: job(jobAwaiting) });
    expect(state.current).toBe(4);
    expect(state.stages[3].status).toBe("blocked");
    expect(state.stages[3].summary).toBe("Waiting on 2 decisions");
    expect(state.stages[4].status).toBe("future");
  });

  it("completed: stage 5 is current and summarises the report's counts", () => {
    const state = derive({ job: job(jobCompleted) });
    expect(state.current).toBe(5);
    expect(statuses(state)).toEqual(["done", "done", "done", "done", "current"]);
    expect(state.stages[2].summary).toBe("To xyz");
    expect(state.stages[3].summary).toBe("No decision needed");
    expect(state.stages[4].summary).toBe("Converted: 2 kept, 7 removed");
    expect(state.stages[4].tone).toBe("removed");
  });

  it("refused: a completed job whose report refuses opens stage 5 on the refusal", () => {
    const report = (refusedRecord as unknown as { conversion_report: ConversionReport }).conversion_report;
    const state = derive({
      job: job({ ...jobCompleted, result: { conversion_report: report } }),
    });
    expect(state.current).toBe(5);
    expect(state.stages[4].summary).toBe("Refused: no file was written");
    expect(state.stages[4].tone).toBe("removed");
  });

  it("failed, expired and cancelled each land on stage 5 in their own words", () => {
    expect(derive({ job: job(jobFailed) }).stages[4].summary).toBe("Failed: no file was written");
    const expired = derive({ job: job(jobExpired) });
    expect(expired.current).toBe(5);
    expect(expired.stages[3].summary).toBe("No recovery choice was made");
    expect(expired.stages[4].summary).toBe("Refused: the decision window expired");
    expect(derive({ job: job(jobCancelled) }).stages[4].summary).toBe("Cancelled: no file was written");
  });

  it("an unreachable job blocks stage 4 rather than guessing an outcome", () => {
    const state = derive({ job: { status: "error" } });
    expect(state.current).toBe(4);
    expect(state.stages[3].status).toBe("blocked");
    expect(state.stages[4].summary).toBe("No report yet");
  });
});

describe("deriveStageState on the report route (pipeline bench S3, D307)", () => {
  const record = suppliedCellRecord as unknown as ConversionRecord;

  it("a loaded record opens stage 5 and fills stages 3 and 4 from what it recorded", () => {
    const state = derive({ conversion: { status: "ready", record } });
    expect(state.current).toBe(5);
    expect(state.stages[2].summary).toBe(`To ${record.target.format_id}`);
    expect(state.stages[3].summary).toBe("2 decisions recorded");
    expect(state.stages[4].summary).toMatch(/^Converted: /);
  });

  it("a record whose upload has expired still opens: the source says so without blocking", () => {
    const state = derive({ discovery: { status: "error", code: "NOT_FOUND" }, conversion: { status: "ready", record } });
    expect(state.current).toBe(5);
    expect(state.stages[0].summary).toBe("The source could not be read (NOT_FOUND)");
    expect(state.stages[0].status).not.toBe("blocked");
    expect(state.stages[4].status).toBe("current");
  });

  it("loading and unreachable records each say so on stage 5, never an invented outcome", () => {
    expect(derive({ conversion: { status: "loading" } }).stages[4].summary).toBe("Loading this record…");
    const missing = derive({ conversion: { status: "error", code: "NOT_FOUND" } });
    expect(missing.stages[4].status).toBe("blocked");
    expect(missing.stages[4].summary).toBe("This record could not be loaded (NOT_FOUND)");
  });

  it("recordedDecisions counts the Assumptions a conversion paused for, never the repairs", () => {
    const report = structuredClone(record.conversion_report);
    expect(recordedDecisions(report).map((a) => a.scenario)).toEqual(["frame_selection", "missing_lattice"]);
    report.assumptions = [
      ...report.assumptions,
      { ...report.assumptions[0], id: "r1", scenario: "repair", choice: "wrap_into_cell" },
    ];
    expect(recordedDecisions(report)).toHaveLength(2);
  });
});
