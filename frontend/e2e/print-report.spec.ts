import { expect, test } from "@playwright/test";
import { seedCompletedConversion } from "./support/api";

/**
 * The report stage, on screen and on paper (pipeline bench S3, D307; redesign §9).
 *
 * `/f/[file_id]/report/[cid]` is the bench with stage 5 open on the durable record: the bench's
 * filename is the page's one `<h1>`, the record's quantitative headline steps down to an `<h2>`, and
 * the record body is set on the paper surface (`data-surface="paper"`) so a printed record reads the
 * same in every lab whatever the theme. Under print media the app chrome (toolbar, Sources rail,
 * status bar, drawers) and the interactive extras (the viewers, re-validate, the convert-again link)
 * fall away, and the report itself (headline, summary, outcome table, validation, provenance)
 * remains. Print is asserted against `emulateMedia`, which applies the real `print:` variants.
 */

test.use({ viewport: { width: 1280, height: 900 } });

test("the report route opens stage 5 on the paper surface, and prints the report without the chrome", async ({
  page,
  request,
}) => {
  const { conversionId, fileId } = await seedCompletedConversion(request);
  await page.goto(`/f/${fileId}/report/${conversionId}`);

  // Screen: the bench, stage 5 current and open, the record on the paper surface.
  const ledger = page.getByRole("list", { name: "Conversion pipeline" });
  const reportStage = ledger.getByRole("button", { name: /^5\s*Report/ });
  await expect(reportStage).toHaveAttribute("aria-expanded", "true", { timeout: 30_000 });
  const record = page.getByTestId("conversion-record");
  await expect(record).toHaveAttribute("data-surface", "paper");
  await expect(record).toHaveAttribute("data-print-expand", "");
  const headline = record.getByRole("heading", { level: 2, name: /^Converted — / });
  await expect(headline).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  // The record drove stage 3 too: the target it went to.
  await expect(ledger.getByText("To xyz", { exact: true })).toBeVisible();

  // The chrome is on screen before printing.
  await expect(page.getByRole("banner")).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Sources" })).toBeVisible();

  // Paper: the chrome and the interactive extras fall away; the report stays.
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("banner")).toBeHidden();
  await expect(page.getByRole("navigation", { name: "Sources" })).toBeHidden();
  await expect(page.getByRole("contentinfo")).toBeHidden();
  await expect(page.getByRole("tablist", { name: "Structure and Compare" })).toBeHidden();
  await expect(page.getByRole("button", { name: "Re-validate" })).toBeHidden();
  await expect(page.getByRole("link", { name: "Convert again with different choices" })).toBeHidden();

  await expect(headline).toBeVisible();
  await expect(record.getByTestId("outcome-table")).toBeVisible();
  await expect(record.getByRole("heading", { name: "Validation report" })).toBeVisible();

  // Back on screen, everything returns.
  await page.emulateMedia({ media: "screen" });
  await expect(page.getByRole("banner")).toBeVisible();
});
