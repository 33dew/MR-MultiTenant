import { expect, test } from "@playwright/test";
import { signInToAdmin } from "../support/accounts.ts";
import { hosts } from "../support/hosts.ts";

const notFound = "Nie znaleźliśmy tej strony";

test("a product added for one store shows up only in that store", async ({ page }) => {
  const suffix = Date.now().toString(36);
  const name = `Robot kroczący ${suffix}`;
  const slug = `robot-kroczacy-${suffix}`;

  await signInToAdmin(page);
  await page.goto(`${hosts.admin}/products/new`);
  await page.getByLabel("Nazwa").fill(name);
  await page.getByLabel("Slug").fill(slug);
  await page.getByLabel("SKU").fill(`E2E-${suffix}`.toUpperCase());
  await page.getByLabel("Status").selectOption({ label: "Aktywny" });
  await page.getByLabel("Cena (zł)").fill("59,99");
  await page.getByLabel("Liczba sztuk", { exact: true }).fill("5");
  const toys = page
    .getByRole("listitem")
    .filter({ has: page.getByRole("checkbox", { name: "Zabawki", exact: true }) });
  await expect(async () => {
    await toys.getByRole("checkbox", { name: "Zabawki", exact: true }).check();
    await expect(toys.getByRole("checkbox", { name: "Widoczny w sklepie Zabawki" })).toBeEnabled({
      timeout: 1_000,
    });
  }).toPass();
  await page.getByRole("button", { name: "Utwórz produkt" }).click();
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();

  await page.goto(`${hosts.toys}/szukaj?q=${encodeURIComponent(suffix)}`);
  await page.getByRole("link", { name: new RegExp(name) }).click();
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
  await expect(page.getByRole("button", { name: "Dodaj do koszyka" })).toBeEnabled();

  for (const store of [hosts.auto, hosts.main]) {
    const response = await page.goto(`${store}/p/${slug}`);

    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1, name: notFound })).toBeVisible();
  }
});

test("a product from one store is not found in another", async ({ page }) => {
  const toy = "puzzle-3d-zamek-w-malborku";

  const own = await page.goto(`${hosts.toys}/p/${toy}`);
  expect(own?.status()).toBe(200);
  await expect(
    page.getByRole("heading", { level: 1, name: "Puzzle 3D Zamek w Malborku" }),
  ).toBeVisible();

  const foreign = await page.goto(`${hosts.auto}/p/${toy}`);
  expect(foreign?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1, name: notFound })).toBeVisible();
  await expect(page.getByText("Puzzle 3D Zamek w Malborku")).toHaveCount(0);
});
