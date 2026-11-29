import { expect, test } from "@playwright/test";
import { FIXTURES, uploadFixture } from "./support/api";

/**
 * The bench ledger (pipeline bench S2, D306; redesign §5, §6). `/f/[file_id]` is one page: a sticky
 * strip of five stages over an ordered ledger of the same five, each an `<h2>` disclosure. Which
 * stage is *current* is derived from what the server has said; which row is *open* follows the URL
 * (`?stage=`), written with `replace` so expanding a row never adds a history entry.
 */

test.use({ viewport: { width: 1440, height: 900 } });

const header = (n: number, title: string) => new RegExp(`^${n}\\s*${title}`);

test("a read file opens on the Target stage, and the URL decides which row is open", async ({
  page,
  request,
}) => {
  const fileId = await uploadFixture(request, FIXTURES.workedExample);
  await page.goto(`/f/${fileId}`);
  await expect(page.getByText(/^Detected\s/)).toBeVisible({ timeout: 30_000 });

  const ledger = page.getByRole("list", { name: "Conversion pipeline" });
  await expect(ledger.getByRole("heading", { level: 2 })).toHaveCount(5);
  const target = ledger.getByRole("button", { name: header(3, "Target") });
  await expect(target).toHaveAttribute("aria-expanded", "true");
  const strip = page.getByRole("navigation", { name: "Pipeline stages" });
  await expect(strip.getByRole("button", { name: /Target/ })).toHaveAttribute("aria-current", "step");

  // Open Contents from its header: the URL records it, the current step does not move.
  const contents = ledger.getByRole("button", { name: header(2, "Contents") });
  await contents.click();
  await expect(page).toHaveURL(new RegExp(`/f/${fileId}\\?stage=2$`));
  await expect(contents).toHaveAttribute("aria-expanded", "true");
  await expect(target).toHaveAttribute("aria-expanded", "false");
  await expect(strip.getByRole("button", { name: /Target/ })).toHaveAttribute("aria-current", "step");

  // A reload rebuilds the same ledger from the URL.
  await page.reload();
  await expect(ledger.getByRole("button", { name: header(2, "Contents") })).toHaveAttribute(
    "aria-expanded",
    "true",
    { timeout: 30_000 },
  );

  // The header is a real button: Enter folds it, leaving every row closed.
  await ledger.getByRole("button", { name: header(2, "Contents") }).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/[?&]stage=0\b/);
  await expect(ledger.getByRole("region")).toHaveCount(0);

  // The strip jumps to a stage the same way.
  await strip.getByRole("button", { name: /Target/ }).click();
  await expect(page).toHaveURL(/[?&]stage=3\b/);
  await expect(ledger.getByRole("button", { name: header(3, "Target") })).toHaveAttribute(
    "aria-expanded",
    "true",
  );
});

test("the chosen target survives folding and reopening the Target stage", async ({ page, request }) => {
  const fileId = await uploadFixture(request, FIXTURES.workedExample);
  await page.goto(`/f/${fileId}`);
  const ledger = page.getByRole("list", { name: "Conversion pipeline" });
  const target = ledger.getByRole("button", { name: header(3, "Target") });
  await expect(target).toHaveAttribute("aria-expanded", "true", { timeout: 30_000 });

  await page.getByRole("button", { name: "Plain XYZ", exact: true }).click();
  await expect(page.getByRole("table", { name: "Pre-flight prediction for Plain XYZ" })).toBeVisible();

  await target.click();
  await expect(page.getByRole("table", { name: "Pre-flight prediction for Plain XYZ" })).toHaveCount(0);
  await target.click();
  await expect(page.getByRole("table", { name: "Pre-flight prediction for Plain XYZ" })).toBeVisible();
});
