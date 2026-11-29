import { expect, test } from "@playwright/test";
import { FIXTURES, fixturePath, uploadFixture } from "./support/api";

/**
 * The bench drawers (pipeline bench S1, D305; redesign §4, §6, §7). On a `/f/[file_id]` route the
 * right edge carries a vertical "Drawers" tablist. A tab opens at most one drawer beside the page,
 * named by its tab; `?drawer=` in the URL is the source of truth, so a reload or a link reopens it.
 * The drawer resizes from the keyboard within 320–720 px, and this browser tab remembers the last
 * drawer and width per file. Below 1024 px an open drawer is a modal sheet instead.
 *
 * S4 fills the four bodies: Structure (the viewer, with Output and Compare modes on a report route),
 * Raw (the bytes this browser kept when it uploaded the file), Provenance, and Analysis. The old
 * `/f/[file_id]/structure` and `/analysis` routes redirect into their drawers.
 */

test.use({ viewport: { width: 1440, height: 900 } });

test("a drawer opens from its tab, lives in the URL, and closes back to its tab", async ({
  page,
  request,
}) => {
  const fileId = await uploadFixture(request, FIXTURES.workedExample);
  await page.goto(`/f/${fileId}`);
  await expect(page.getByText(/^Detected\s/)).toBeVisible({ timeout: 30_000 });

  const tabs = page.getByRole("tablist", { name: "Drawers" });
  await expect(tabs).toHaveAttribute("aria-orientation", "vertical");
  await expect(page.getByRole("complementary", { name: "Raw" })).toHaveCount(0);

  const rawTab = tabs.getByRole("tab", { name: "Raw" });
  await rawTab.click();
  const drawer = page.getByRole("complementary", { name: "Raw" });
  await expect(drawer).toBeVisible();
  // This file was uploaded through the API, not this browser, so there are no bytes to show.
  await expect(drawer.getByTestId("raw-absent")).toContainText("This browser does not hold this file's bytes.");
  await expect(rawTab).toHaveAttribute("aria-selected", "true");
  await expect(page).toHaveURL(new RegExp(`/f/${fileId}\\?drawer=raw$`));

  // The URL reopens it on a fresh load.
  await page.reload();
  await expect(page.getByRole("complementary", { name: "Raw" })).toBeVisible({ timeout: 30_000 });

  // A different tab swaps the drawer; there is never more than one.
  await tabs.getByRole("tab", { name: "Structure" }).click();
  const structure = page.getByRole("complementary", { name: "Structure" });
  await expect(structure).toBeVisible();
  await expect(page.getByRole("complementary")).toHaveCount(1);
  await expect(structure.getByRole("heading", { level: 2, name: "Structure", exact: true })).toBeVisible();

  // Escape closes it and returns focus to its tab.
  await structure.getByRole("separator").focus();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("complementary")).toHaveCount(0);
  await expect(tabs.getByRole("tab", { name: "Structure" })).toBeFocused();
  await expect(page).toHaveURL(new RegExp(`/f/${fileId}$`));
});

test("the drawer resizes from the keyboard and remembers its width for the file", async ({
  page,
  request,
}) => {
  const fileId = await uploadFixture(request, FIXTURES.workedExample);
  await page.goto(`/f/${fileId}?drawer=provenance`);
  const drawer = page.getByRole("complementary", { name: "Provenance" });
  await expect(drawer).toBeVisible({ timeout: 30_000 });

  const handle = page.getByRole("separator", { name: "Resize Provenance drawer" });
  await expect(handle).toHaveAttribute("aria-valuenow", "400");
  await handle.focus();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await expect(handle).toHaveAttribute("aria-valuenow", "432");
  await page.keyboard.press("End");
  await expect(handle).toHaveAttribute("aria-valuenow", "720");
  const box = await drawer.boundingBox();
  expect(Math.round(box?.width ?? 0)).toBe(720);

  // Leave the file with no `drawer` in the URL and come back: the drawer and its width return.
  await page.goto("/formats");
  await page.goto(`/f/${fileId}`);
  await expect(page.getByRole("complementary", { name: "Provenance" })).toBeVisible({
    timeout: 30_000,
  });
  await expect(page).toHaveURL(/[?&]drawer=provenance\b/);
  await expect(page.getByRole("separator", { name: "Resize Provenance drawer" })).toHaveAttribute(
    "aria-valuenow",
    "720",
  );

  // Closing sticks: a later visit with no `drawer` stays closed.
  await page.getByRole("button", { name: "Close Provenance" }).click();
  await expect(page.getByRole("complementary")).toHaveCount(0);
  await page.goto("/formats");
  await page.goto(`/f/${fileId}`);
  await expect(page.getByText(/^Detected\s/)).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole("complementary")).toHaveCount(0);
});

test("below 1024 px an open drawer is a modal sheet", async ({ page, request }) => {
  const fileId = await uploadFixture(request, FIXTURES.workedExample);
  await page.setViewportSize({ width: 900, height: 900 });
  await page.goto(`/f/${fileId}`);
  await expect(page.getByText(/^Detected\s/)).toBeVisible({ timeout: 30_000 });

  await page.getByRole("tablist", { name: "Drawers" }).first().getByRole("tab", { name: "Analysis" }).click();
  const sheet = page.getByRole("dialog", { name: "Analysis" });
  await expect(sheet).toBeVisible();
  await expect(page.getByRole("complementary")).toHaveCount(0);
  await expect(sheet.getByRole("heading", { level: 2, name: "Analysis", exact: true })).toBeVisible();

  // The sheet carries the same tabs; switching keeps it open on the new drawer.
  await sheet.getByRole("tab", { name: "Raw" }).click();
  await expect(page.getByRole("dialog", { name: "Raw" })).toBeVisible();
  await expect(page).toHaveURL(/[?&]drawer=raw\b/);

  await page.getByRole("button", { name: "Close Raw" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page).not.toHaveURL(/drawer=/);
});

test("the Raw drawer shows the bytes this browser uploaded, and the Provenance drawer the file's identity", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Convert a file" }).click();
  await page.getByLabel("Choose a file to convert").setInputFiles(fixturePath(FIXTURES.workedExample.file));
  await page.waitForURL("**/f/**");
  await expect(page.getByText(/^Detected\s/)).toBeVisible({ timeout: 30_000 });

  const tabs = page.getByRole("tablist", { name: "Drawers" });
  await tabs.getByRole("tab", { name: "Raw" }).click();
  const raw = page.getByRole("complementary", { name: "Raw" });
  const contents = raw.getByRole("region", { name: "Contents of worked-example.extxyz" });
  await expect(contents).toBeVisible({ timeout: 30_000 });
  await expect(raw.getByTestId("raw-extent")).toContainText(/^Showing [\d,]+ bytes of [\d,]+ bytes$/);
  await expect(raw.getByRole("link", { name: "Download the original" })).toHaveAttribute("download", "worked-example.extxyz");

  // The preview survives a reload of this tab; the original File does not.
  await page.reload();
  await expect(page.getByRole("region", { name: "Contents of worked-example.extxyz" })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText("The original can be downloaded only before this tab reloads.")).toBeVisible();

  await tabs.getByRole("tab", { name: "Provenance" }).click();
  const provenance = page.getByRole("complementary", { name: "Provenance" }).getByTestId("file-provenance");
  await expect(provenance).toContainText("worked-example.extxyz", { timeout: 30_000 });
  await expect(provenance).toContainText("Extended XYZ");
});

test("the old structure and analysis routes open their drawers", async ({ page, request }) => {
  const fileId = await uploadFixture(request, FIXTURES.workedExample);
  await page.goto(`/f/${fileId}/structure`);
  await expect(page).toHaveURL(new RegExp(`/f/${fileId}\\?drawer=structure$`));
  await expect(page.getByRole("complementary", { name: "Structure" })).toBeVisible({ timeout: 30_000 });
  await page.goto(`/f/${fileId}/analysis`);
  await expect(page).toHaveURL(new RegExp(`/f/${fileId}\\?drawer=analysis$`));
  await expect(page.getByRole("complementary", { name: "Analysis" })).toBeVisible({ timeout: 30_000 });
});
