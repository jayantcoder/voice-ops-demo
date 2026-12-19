import { expect, test, type Page } from "@playwright/test";

/** Fails the test on any console error, including CSP violations. */
function watchConsole(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

const firstPhone = (page: Page) => page.locator("tbody tr.row").first().locator(".mono.small");

test("agent view masks customer details and sends a CSP", async ({ page }) => {
  const errors = watchConsole(page);
  const res = await page.goto("/");
  expect(res?.headers()["content-security-policy"]).toContain("script-src 'self' 'nonce-");
  await expect(page.locator("tbody tr.row")).toHaveCount(15);
  await expect(firstPhone(page)).toHaveText(/XXXXXX/);
  expect(errors).toEqual([]);
});

test("filters live in the URL and the drawer shows the transcript", async ({ page }) => {
  const errors = watchConsole(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Collections", exact: true }).click();
  await expect(page).toHaveURL(/workflow=Collections/);
  await expect(page.locator("tbody tr.row").first()).toContainText("Collections");

  await page.locator("tbody tr.row").first().click();
  const drawer = page.getByRole("dialog");
  await expect(drawer.locator(".transcript li").first()).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();
  expect(errors).toEqual([]);
});

test("admin needs the passcode, and signing out masks data again", async ({ page }) => {
  await page.goto("/");
  await expect(firstPhone(page)).toHaveText(/XXXXXX/);

  await page.getByRole("button", { name: "Admin view" }).click();
  await page.getByLabel("Admin passcode").fill("wrong-passcode");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.locator(".passcode").getByRole("alert")).toHaveText("Wrong passcode.");

  await page.getByLabel("Admin passcode").fill("e2e-passcode");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(firstPhone(page)).not.toHaveText(/XXXXXX/);

  await page.getByRole("button", { name: "Agent view" }).click();
  await expect(firstPhone(page)).toHaveText(/XXXXXX/);
});

test("the role can't be forced from the URL or a cross-site request", async ({ request }) => {
  const list = await (await request.get("/api/calls?role=admin&pageSize=3")).json();
  for (const item of list.items) expect(item.phone).toMatch(/XXXXXX/);

  const noOrigin = await request.post("/api/session", { data: { passcode: "e2e-passcode" } });
  expect(noOrigin.status()).toBe(403);

  const otherSite = await request.post("/api/session", {
    data: { passcode: "e2e-passcode" },
    headers: { Origin: "https://evil.example" },
  });
  expect(otherSite.status()).toBe(403);
});

test("CSV export is masked for agents", async ({ request }) => {
  const res = await request.get("/api/export?outcome=Escalated");
  expect(res.headers()["content-type"]).toContain("text/csv");
  const [, firstRow] = (await res.text()).split("\r\n");
  expect(firstRow).toMatch(/XXXXXX/);
});
