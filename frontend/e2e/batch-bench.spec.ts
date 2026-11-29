import { expect, test, type Page } from "@playwright/test";
import { cancelJob, FIXTURES, uploadFixture } from "./support/api";

/**
 * The batch bench, driven from the UI (pipeline bench S5, D309; redesign §8). Two files ticked in
 * the Sources rail turn stage 3 into batch mode; Run submits one `POST /v1/batch/convert` and lands
 * on `/b/[job_id]`, whose stage 5 table, zip, CSV, rail entry and history row are all asserted
 * against the running stack.
 *
 * One file converts cleanly (the worked example → POSCAR); the other (the relaxation trajectory)
 * needs a frame decision, and since the batch allows a pause it waits on its own bench — the batch
 * makes no choice for it, and its row offers Resolve. The `afterEach` cancels the paused child and
 * the parent so a persistent stack does not keep a concurrency slot busy.
 */

let parentId: string | undefined;
let pausedChildId: string | undefined;

test.afterEach(async ({ request }) => {
  if (pausedChildId) await cancelJob(request, pausedChildId);
  if (parentId) await cancelJob(request, parentId);
  pausedChildId = undefined;
  parentId = undefined;
});

async function seriousViolations(page: Page): Promise<{ id: string; help: string }[]> {
  await page.addScriptTag({ path: require.resolve("axe-core") });
  const result = await page.evaluate(async () => {
    const axe = (window as unknown as { axe: { run: (ctx: Document, opts: unknown) => Promise<unknown> } }).axe;
    return (await axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
    })) as { violations: { id: string; impact: string | null; help: string }[] };
  });
  return result.violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => ({ id: v.id, help: v.help }));
}

function railCheckbox(page: Page, fileId: string) {
  return page
    .getByTestId("source-rail-list")
    .locator("li", { has: page.locator(`a[href="/f/${fileId}"]`) })
    .getByRole("checkbox");
}

test("a batch set up from the rail runs, reports each file, and exports its outputs", async ({ page, request }) => {
  const clean = await uploadFixture(request, FIXTURES.workedExample);
  const paused = await uploadFixture(request, FIXTURES.relaxTraj);

  // Visiting each file's bench records it as a recent; the rail reads recents once per load, so
  // the reload lists both.
  await page.goto(`/f/${paused}`);
  await expect(page.getByRole("heading", { level: 1, name: "relax.traj" })).toBeVisible();
  await page.goto(`/f/${clean}`);
  await expect(page.getByRole("heading", { level: 1, name: "worked-example.extxyz" })).toBeVisible();
  await page.reload();
  await expect(railCheckbox(page, paused)).toBeVisible();
  await expect(railCheckbox(page, clean)).toBeVisible();

  // Ticking two files offers the batch; the bench's stage 3 becomes batch mode.
  await railCheckbox(page, clean).check();
  await expect(page.getByTestId("rail-selection")).toContainText("1 selected · tick one more file for a batch");
  await railCheckbox(page, paused).check();
  await expect(page.getByTestId("rail-selection")).toContainText("2 selected");
  await page.getByRole("link", { name: "Set up the batch" }).click();

  const stage = page.getByTestId("batch-target-stage");
  await expect(stage).toBeVisible();
  await expect(stage).toContainText("Batch mode: 2 files are selected");
  await stage.getByRole("button", { name: "VASP POSCAR", exact: true }).click();
  await expect(stage.getByTestId("selection-preflight-row")).toHaveCount(2);
  await stage.getByRole("button", { name: "Convert 2 files to VASP POSCAR" }).click();

  // The batch bench.
  await page.waitForURL(/\/b\/[^/?#]+$/);
  parentId = new URL(page.url()).pathname.split("/").pop();
  await expect(page.getByRole("heading", { name: "Batch conversion" })).toBeVisible();
  await expect(page.getByText("The batch made no choice for any file.")).toBeVisible();
  await expect(page.getByTestId("batch-stage-target")).toContainText(
    "VASP POSCAR · permissive · profile default · no repairs · applied to 2 files",
  );

  const rows = page.getByTestId("batch-result-row");
  await expect(rows).toHaveCount(2);
  const converted = rows.filter({ hasText: "Converted" });
  await expect(converted).toHaveCount(1, { timeout: 30_000 });
  await expect(converted.getByRole("link", { name: "worked-example.extxyz" })).toHaveAttribute(
    "href",
    new RegExp(`^/f/${clean}/report/[^/]+$`),
  );
  const waiting = rows.filter({ hasText: "Waiting on a decision" });
  await expect(waiting).toHaveCount(1, { timeout: 30_000 });
  const resolve = waiting.getByRole("link", { name: "Resolve" });
  const resolveHref = await resolve.getAttribute("href");
  expect(resolveHref).toMatch(new RegExp(`^/f/${paused}\\?job=[^&]+$`));
  pausedChildId = resolveHref!.split("job=")[1];

  // Exports: the zip holds only the converted output, and says why the other is not in it.
  await expect(page.getByTestId("batch-zip-excluded")).toContainText("not finished");
  const csvDownload = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export the summary as CSV" }).click();
  expect((await csvDownload).suggestedFilename()).toBe(`batch-${parentId}.csv`);
  const zipDownload = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download 1 output as a zip" }).click();
  expect((await zipDownload).suggestedFilename()).toBe(`batch-${parentId}.zip`);
  await expect(page.getByRole("status").filter({ hasText: "Saved 1 file in one zip." })).toBeVisible();

  // The rail lists the batch as its own entry, marked current on its bench.
  const railBatch = page.getByTestId("rail-batch");
  await expect(railBatch).toHaveCount(1);
  await expect(railBatch.getByRole("link", { name: /Batch · 2 → VASP POSCAR/ })).toHaveAttribute("aria-current", "page");

  const violations = await seriousViolations(page);
  expect(violations, JSON.stringify(violations, null, 2)).toEqual([]);

  // Resolve opens the paused file's own bench, where the decision is made.
  await resolve.click();
  await page.waitForURL(new RegExp(`/f/${paused}\\?job=`));

  // History lists the batch this browser started, and says only such batches appear.
  await page.goto("/history");
  await expect(page.getByRole("heading", { name: "Batches started in this browser" })).toBeVisible();
  await expect(page.getByText("Only batches started in this browser appear here.")).toBeVisible();
  await expect(page.getByTestId("history-batch").getByRole("link", { name: "Batch · 2 → VASP POSCAR" })).toHaveAttribute(
    "href",
    `/b/${parentId}`,
  );
});
