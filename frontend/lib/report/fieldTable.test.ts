import { describe, expect, it } from "vitest";
import {
  FATE_ORDER,
  groupOutcomeRows,
  groupPredictionRows,
  outcomeRows,
  predictionRows,
  residualsFor,
} from "./fieldTable";
import { buildPreflightPreview } from "@/lib/preflight";
import { writableTargets, type CapabilitiesMap } from "@/lib/capabilities/types";
import type { ConversionRecord, DiscoveryReport, ValidationReport } from "./types";
import lossyRecord from "@/components/__fixtures__/conversion.record.json";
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

describe("outcome rows (pipeline bench S3, D307)", () => {
  const record = lossyRecord as unknown as ConversionRecord;
  const report = record.conversion_report;
  const validation = record.validation_report as ValidationReport;

  it("is one row per report entry: the no-loss invariant on the table's own input", () => {
    const rows = outcomeRows(report);
    expect(rows.filter((r) => r.outcome === "lost")).toHaveLength(report.removed.length);
    expect(rows.filter((r) => r.outcome === "kept")).toHaveLength(report.preserved.length);
  });

  it("groups outcome-first with empty groups omitted, and filters only what is shown", () => {
    const rows = outcomeRows(report);
    const groups = groupOutcomeRows(rows, "outcome", "all");
    expect(groups.map((g) => g.key)).toEqual(["lost", "kept"]);
    expect(groups.every((g) => g.rows.length > 0)).toBe(true);
    expect(groupOutcomeRows(rows, "outcome", "kept").map((g) => g.key)).toEqual(["kept"]);
    // The filter never touches the model: the full row set is unchanged.
    expect(outcomeRows(report)).toHaveLength(rows.length);
  });

  it("residualsFor reads the engine's measurement for a path, with its unit", () => {
    const [rmsd] = residualsFor("atoms.positions", validation);
    expect(rmsd.checkId).toBe("positions_rmsd");
    expect(rmsd.status).toBe("pass");
    expect(rmsd.text).toBe("rmsd 0 Å; max displacement 0 Å");
  });

  it("residualsFor claims no residual for counts, skipped checks, or a missing path or report", () => {
    expect(residualsFor(null, validation)).toEqual([]);
    expect(residualsFor("atoms.positions", null)).toEqual([]);
    // atom_count and species_preservation measure counts only (expected/found, mismatches).
    expect(residualsFor("atoms.symbols", validation)).toEqual([]);
    // lattice_consistency names the cell but was skipped; absence_conformance only counts the
    // removed paths it checked.
    expect(residualsFor("cell.lattice_vectors", validation)).toEqual([]);
  });
});
