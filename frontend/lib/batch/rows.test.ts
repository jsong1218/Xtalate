import { describe, expect, it } from "vitest";
import type { JobEnvelope } from "@/lib/api/queries";
import { batchCsv, batchRows, zipEntryName, zipExclusion, type BatchRow } from "./rows";
import { batchTallyLine } from "./tally";

/** Pipeline bench S5 (D309): the batch rows read the service's own envelopes, never recompute. */

function report(status: "success" | "refused", filename: string, extra: Record<string, unknown> = {}) {
  return {
    status,
    source: { filename, format_id: "xyz" },
    preserved: [{}, {}, {}],
    removed: [{}],
    assumptions: [{}],
    supplied: [{}],
    refusal: status === "refused" ? { message: "The target needs a lattice." } : null,
    ...extra,
  };
}

function envelope(partial: Record<string, unknown>): JobEnvelope {
  return { job_id: "p", kind: "batch_convert", state: "running", ...partial } as unknown as JobEnvelope;
}

const parent = envelope({
  children: [
    { job_id: "c1", file_id: "f1", state: "completed" },
    { job_id: "c2", file_id: "f2", state: "completed" },
    { job_id: "c3", file_id: "f3", state: "awaiting_recovery" },
    { job_id: "c4", file_id: "f4", state: "failed" },
  ],
});

const children: Record<string, JobEnvelope> = {
  c1: envelope({
    job_id: "c1",
    state: "completed",
    result: {
      conversion_id: "conv1",
      conversion_report: report("success", "a.xyz"),
      validation_report: { status: "passed" },
      download: { available: true, requires_ack: false, filename: "a.cif" },
    },
  }),
  c2: envelope({
    job_id: "c2",
    state: "completed",
    result: {
      conversion_id: "conv2",
      conversion_report: report("refused", "b.xyz"),
      validation_report: null,
      download: null,
    },
  }),
  c3: envelope({ job_id: "c3", state: "awaiting_recovery" }),
  c4: envelope({ job_id: "c4", state: "failed", error: { code: "PARSE_ERROR", message: "Line 3 is not a number." } }),
};

describe("batchRows", () => {
  const rows = batchRows(parent, children);

  it("keeps the parent's manifest order and numbers from one", () => {
    expect(rows.map((r) => [r.index, r.fileId, r.childJobId])).toEqual([
      [1, "f1", "c1"],
      [2, "f2", "c2"],
      [3, "f3", "c3"],
      [4, "f4", "c4"],
    ]);
  });

  it("reads counts from the report's own lists, assumptions and supplied together", () => {
    expect(rows[0]).toMatchObject({ kept: 3, dropped: 1, assumed: 2, validation: "passed", outcome: "converted" });
    expect(rows[0].conversionId).toBe("conv1");
  });

  it("leaves counts absent, not zero, for a refused or unfinished file", () => {
    expect(rows[1]).toMatchObject({ kept: null, dropped: null, assumed: null, outcome: "refused" });
    expect(rows[1].reason).toBe("The target needs a lattice.");
    expect(rows[2]).toMatchObject({ kept: null, outcome: null, state: "awaiting_recovery" });
  });

  it("carries a failed child's own error message", () => {
    expect(rows[3]).toMatchObject({ outcome: "failed", reason: "Line 3 is not a number." });
  });

  it("falls back to the parent's entries when a child envelope has not loaded", () => {
    const done = envelope({
      state: "completed",
      children: [{ job_id: "c9", file_id: "f9", state: "completed" }],
      result: {
        entries: [
          {
            file_id: "f9",
            child_job_id: "c9",
            status: "converted",
            conversion_report: report("success", "z.xyz"),
            validation_report: { status: "failed" },
            error: null,
          },
        ],
      },
    });
    const [row] = batchRows(done, {});
    expect(row).toMatchObject({ sourceFilename: "z.xyz", kept: 3, validation: "failed", conversionId: null });
    expect(zipExclusion(row)).toBe("not finished");
  });
});

describe("zipExclusion", () => {
  const rows = batchRows(parent, children);
  it("takes a converted, available, verified output", () => {
    expect(zipExclusion(rows[0])).toBeNull();
  });
  it("names why a row is left out", () => {
    expect(zipExclusion(rows[1])).toMatch(/refused/);
    expect(zipExclusion(rows[2])).toBe("not finished");
    expect(zipExclusion(rows[3])).toMatch(/failed/);
    const expired: BatchRow = { ...rows[0], download: { ...rows[0].download!, available: false } };
    expect(zipExclusion(expired)).toMatch(/expired/);
    const unverified: BatchRow = { ...rows[0], download: { ...rows[0].download!, requires_ack: true } };
    expect(zipExclusion(unverified)).toMatch(/acknowledg/);
  });
});

describe("zipEntryName", () => {
  it("gives each row its own folder so equal names never collide", () => {
    const [row] = batchRows(parent, children);
    expect(zipEntryName(row, "out.cif")).toBe("01-a.xyz/out.cif");
    expect(zipEntryName({ ...row, sourceFilename: "dir/a.xyz" }, "x/y.cif")).toBe("01-dir_a.xyz/x_y.cif");
  });
});

describe("batchCsv", () => {
  it("writes one CRLF line per file and quotes cells that need it", () => {
    const csv = batchCsv(batchRows(parent, children));
    const lines = csv.split("\r\n");
    expect(lines[0]).toBe("file,file_id,source_format,kept,dropped,assumed,validation,status,reason,conversion_id");
    expect(lines[1]).toBe("a.xyz,f1,xyz,3,1,2,passed,converted,,conv1");
    expect(lines[2]).toBe("b.xyz,f2,xyz,,,,,refused,The target needs a lattice.,conv2");
    expect(lines[3]).toBe(",f3,,,,,,awaiting_recovery,,");
    expect(lines.at(-1)).toBe("");
  });

  it("escapes quotes and commas", () => {
    const [row] = batchRows(parent, children);
    const csv = batchCsv([{ ...row, reason: 'said "no", twice' }]);
    expect(csv).toContain('"said ""no"", twice"');
  });
});

describe("batchTallyLine", () => {
  it("reads a completed batch's own tallies", () => {
    const done = envelope({ state: "completed", result: { tallies: { total: 4, converted: 2, refused: 1, failed: 1 } } });
    expect(batchTallyLine(done)).toBe("2 converted · 1 refused · 1 failed of 4");
    const clean = envelope({ state: "completed", result: { tallies: { total: 3, converted: 3, refused: 0, failed: 0 } } });
    expect(batchTallyLine(clean)).toBe("3 converted of 3");
  });

  it("counts children while in flight, naming the ones waiting on a decision", () => {
    expect(batchTallyLine(parent)).toBe("3 of 4 finished · 1 waiting on a decision");
  });

  it("names a cancelled or failed batch", () => {
    expect(batchTallyLine(envelope({ state: "cancelled" }))).toBe("Cancelled");
    expect(batchTallyLine(envelope({ state: "failed" }))).toBe("Failed");
  });
});
