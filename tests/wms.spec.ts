import { expect, test, type Page } from "@playwright/test";

function requireEnv(name: string): string {
  const val = process.env[name];
  if (!val) {
    throw new Error(
      `Missing required environment variable ${name} for Playwright tests.`
    );
  }
  return val;
}

const ADMIN_USER = () => requireEnv("EVAL_ADMIN_USERNAME");
const ADMIN_PASS = () => requireEnv("EVAL_ADMIN_PASSWORD");
const AUDITOR_USER = () => requireEnv("EVAL_AUDITOR_USERNAME");
const AUDITOR_PASS = () => requireEnv("EVAL_AUDITOR_PASSWORD");
const TECH_USER = () => requireEnv("EVAL_TECHNICIAN_USERNAME");
const TECH_PASS = () => requireEnv("EVAL_TECHNICIAN_PASSWORD");

async function loginAs(page: Page, username: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign In" }).click();
  await expect(page.getByTestId("user-pill")).toContainText(username);
}

test.describe("PalletFlow WMS end-to-end workflows", () => {
  test("technician loads and unloads pallet with cross-session sync within 5s", async ({
    browser,
  }) => {
    const techContext = await browser.newContext();
    const auditorContext = await browser.newContext();
    const techPage = await techContext.newPage();
    const auditorPage = await auditorContext.newPage();

    try {
      await loginAs(techPage, TECH_USER(), TECH_PASS());
      await loginAs(auditorPage, AUDITOR_USER(), AUDITOR_PASS());

      // Technician should not see Auditor Dashboard or User Admin links
      await expect(
        techPage.getByRole("link", { name: "Auditor Dashboard" })
      ).toHaveCount(0);
      await expect(
        techPage.getByRole("link", { name: "User Admin" })
      ).toHaveCount(0);

      // Verify A1 is Transfer Point and A2 is Free
      await expect(techPage.getByTestId("cell-A1")).toHaveAttribute(
        "data-status",
        "TRANSFER_POINT"
      );
      const cellA2 = techPage.getByTestId("cell-A2");
      await expect(cellA2).toHaveAttribute("data-status", "FREE");

      // Auditor also sees A2 as FREE initially
      await expect(auditorPage.getByTestId("cell-A2")).toHaveAttribute(
        "data-status",
        "FREE"
      );

      // Technician loads a unique pallet into A2
      const uniqueSuffix = Date.now().toString().slice(-6);
      const palletNo = `PLT-E2E-${uniqueSuffix}`;
      await cellA2.click();
      await techPage.getByRole("button", { name: "Load to A2" }).click();

      await techPage.getByLabel("Pallet Number").fill(palletNo);
      await techPage.getByLabel("Barcode").fill(`890999${uniqueSuffix}`);
      await techPage.getByLabel("Item / Product Name").fill("E2E Test Motors");
      await techPage.getByLabel("Quantity").fill("25");
      await techPage.getByRole("button", { name: "Confirm Load" }).click();

      // Technician sees A2 occupied and details displayed
      await expect(cellA2).toHaveAttribute("data-status", "OCCUPIED");
      await expect(techPage.getByTestId("detail-pallet-number")).toHaveText(
        palletNo
      );

      // Cross-session check: Auditor map updates within 5 seconds without reload
      await expect(auditorPage.getByTestId("cell-A2")).toHaveAttribute(
        "data-status",
        "OCCUPIED",
        { timeout: 5000 }
      );

      // Technician unloads A2 (two-step confirmation)
      await techPage.getByRole("button", { name: "Unload A2" }).click();
      await techPage.getByRole("button", { name: "Confirm Unload" }).click();
      await expect(cellA2).toHaveAttribute("data-status", "FREE");

      // Auditor sees A2 return to FREE within 5 seconds
      await expect(auditorPage.getByTestId("cell-A2")).toHaveAttribute(
        "data-status",
        "FREE",
        { timeout: 5000 }
      );
    } finally {
      await techContext.close();
      await auditorContext.close();
    }
  });

  test("auditor can inspect dashboard and shuttle status in read-only mode", async ({
    page,
  }) => {
    await loginAs(page, AUDITOR_USER(), AUDITOR_PASS());

    // Auditor should not see Load button on map
    await expect(page.getByRole("button", { name: "Load" })).toHaveCount(0);

    // Shuttle Status page
    await page.getByRole("link", { name: "Shuttle Status" }).click();
    await expect(page.getByTestId("shuttle-identifier")).toContainText("SH-01");
    await expect(page.getByTestId("shuttle-battery")).toContainText("%");

    // Auditor Dashboard page
    await page.getByRole("link", { name: "Auditor Dashboard" }).click();
    await expect(page.getByTestId("kpi-occupied")).toContainText("/ 24");
    await expect(page.getByTestId("kpi-free")).toContainText("/ 24");
    await expect(
      page.getByRole("img", { name: "7-day occupancy chart" })
    ).toBeVisible();
  });

  test("admin can create, update role, and remove a user", async ({ page }) => {
    await loginAs(page, ADMIN_USER(), ADMIN_PASS());

    await page.getByRole("link", { name: "User Admin" }).click();

    const tempUser = `e2e_user_${Date.now().toString().slice(-5)}`;
    await page.getByLabel("Username").fill(tempUser);
    await page.getByLabel("Password (min 8 chars)").fill("TempPass123!");
    await page.getByTestId("create-user-role").selectOption("AUDITOR");
    await page.getByRole("button", { name: "Create User" }).click();

    const userRow = page.getByTestId(`user-row-${tempUser}`);
    await expect(userRow).toBeVisible();

    await userRow
      .getByLabel(`Role for ${tempUser}`)
      .selectOption("TECHNICIAN");
    await expect(
      page.getByText(`Updated ${tempUser}'s role to TECHNICIAN.`)
    ).toBeVisible();

    await userRow.getByRole("button", { name: "Remove" }).click();
    await expect(userRow).toHaveCount(0);
  });

  test("mobile viewport renders responsive 5x5 grid and navigation without page overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await loginAs(page, AUDITOR_USER(), AUDITOR_PASS());

    await expect(page.getByTestId("cell-A1")).toBeVisible();
    await expect(page.getByTestId("cell-E5")).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > document.documentElement.clientWidth;
    });
    expect(hasHorizontalOverflow).toBe(false);

    await page.getByRole("button", { name: "Toggle navigation menu" }).click();
    await page.getByRole("link", { name: "Auditor Dashboard" }).click();
    await expect(page.getByTestId("kpi-occupied")).toBeVisible();
  });
});
