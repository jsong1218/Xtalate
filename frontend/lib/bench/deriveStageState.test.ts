import { describe, expect, it } from "vitest";
import { deriveStageState, type JobInput, type StageInput } from "./deriveStageState";
import type { JobEnvelope } from "@/lib/api/queries";
import { buildPreflightPreview } from "@/lib/preflight";
import { writableTargets, type CapabilitiesMap } from "@/lib/capabilities/types";
import type { ConversionReport, DiscoveryReport } from "@/lib/report/types";
import capabilitiesFixture from "@/lib/capabilities/__fixtures__/capabilities.json";
import extxyzDiscovery from "@/lib/discovery/__fixtures__/discovery.extxyz.json";
import jobCompleted from "@/components/__fixtures__/job.completed.json";
import jobAwaiting from "@/components/__fixtures__/job.awaiting_recovery.json";
import jobFailed from "@/components/__fixtures__/job.failed.json";
import jobExpired from "@/components/__fixtures__/job.expired.json";
import jobCancelled from "@/components/__fixtures__/job.cancelled.json";
import refusedRecord from "@/components/__fixtures__/conversion.record.refused.json";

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
