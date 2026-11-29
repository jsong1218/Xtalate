import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { LOSS_GLYPHS } from "@/components/loss/icons";
import { FATE_LABELS, OUTCOME_TAG } from "@/lib/report/fieldTable";
import { GROUPING_MODE_LABELS } from "@/lib/report/grouping";
import { STAGE_TITLES } from "@/lib/workspace/railDots";

/**
 * The report-vocabulary lint (pipeline bench S6, D310; redesign §3): `docs/reading-a-report.md`
 * defines every word the field table renders, and this test fails when the UI's labels and the guide
 * drift apart — a renamed outcome, a new prediction, a new loss glyph. Like the error-reference
 * coverage lint it reads the published `docs/` corpus, never `docs/private/`.
 */
const guide = readFileSync(resolve(process.cwd(), "..", "docs", "reading-a-report.md"), "utf-8");

/** A definition-table row whose first cell is the bold term: `| **Term** | … |`. */
function defines(term: string): boolean {
  return guide.includes(`| **${term}** |`);
}

describe("reading-a-report guide", () => {
  it.each(Object.values(FATE_LABELS))("defines the prediction %s", (label) => {
    expect(defines(label), `add a "| **${label}** |" row to docs/reading-a-report.md`).toBe(true);
  });

  it.each(Object.values(OUTCOME_TAG))("defines the outcome %s", (label) => {
    expect(defines(label), `add a "| **${label}** |" row to docs/reading-a-report.md`).toBe(true);
  });

  it.each(Object.values(GROUPING_MODE_LABELS))("names the grouping %s", (label) => {
    expect(guide).toContain(`**${label}**`);
  });

  it.each([...STAGE_TITLES])("names the stage %s", (title) => {
    expect(guide).toContain(`**${title}**`);
  });

  it.each(Object.values(LOSS_GLYPHS).map((g) => [g.glyph, g.label] as const))(
    "lists the glyph %s as %s",
    (glyph, label) => {
      expect(guide).toContain(`| ${glyph} | ${label} |`);
    },
  );

  it("names both tables' columns", () => {
    for (const column of ["Field", "Prediction", "Why", "Outcome", "Detail", "Residual"]) {
      expect(guide).toContain(`**${column}**`);
    }
  });
});
