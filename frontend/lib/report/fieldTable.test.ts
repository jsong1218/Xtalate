import { describe, expect, it } from "vitest";
import { FATE_ORDER, groupPredictionRows, predictionRows } from "./fieldTable";
import { buildPreflightPreview } from "@/lib/preflight";
import { writableTargets, type CapabilitiesMap } from "@/lib/capabilities/types";
import type { DiscoveryReport } from "./types";
import capabilitiesFixture from "@/lib/capabilities/__fixtures__/capabilities.json";
import extxyzDiscovery from "@/lib/discovery/__fixtures__/discovery.extxyz.json";
import nocellDiscovery from "@/lib/discovery/__fixtures__/discovery.xyz_nocell.json";

const targets = writableTargets(capabilitiesFixture as unknown as CapabilitiesMap);
const target = (id: string) => targets.find((t) => t.format_id === id)!;

describe("field table prediction rows (redesign §5, D-B3)", () => {
  it("names every preview item exactly once, outcome-first", () => {
    const preview = buildPreflightPreview(nocellDiscovery as unknown as DiscoveryReport, target("poscar"));
    const rows = predictionRows(preview);
    expect(rows).toHaveLength(preview.carry.length + preview.drop.length + preview.recover.length);
    expect(new Set(rows.map((r) => r.id)).size).toBe(rows.length);
    // A cell-less file to POSCAR needs the lattice decided, so it leads.
    expect(rows[0].fate).toBe("recover");
    expect(rows[0].path).toBe("cell.lattice_vectors");
    const rank = rows.map((r) => FATE_ORDER.indexOf(r.fate));
    expect(rank).toEqual([...rank].sort((a, b) => a - b));
  });

  it("outcome grouping keeps empty groups so 'nothing dropped' is said, not implied", () => {
    const preview = buildPreflightPreview(extxyzDiscovery as unknown as DiscoveryReport, target("extxyz"));
    const groups = groupPredictionRows(predictionRows(preview), "outcome");
    expect(groups.map((g) => g.heading)).toEqual(["Needs a decision", "Will drop", "Will carry"]);
    expect(groups[0].rows).toHaveLength(0);
  });

  it("category grouping buckets by schema category in first-seen order, losing no row", () => {
    const preview = buildPreflightPreview(extxyzDiscovery as unknown as DiscoveryReport, target("poscar"));
    const rows = predictionRows(preview);
    const groups = groupPredictionRows(rows, "category");
    expect(groups.flatMap((g) => g.rows)).toHaveLength(rows.length);
    expect(groups.every((g) => g.rows.every((r) => r.category === g.key))).toBe(true);
  });
});
