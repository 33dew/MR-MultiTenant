import { expect, test } from "@playwright/test";
import { hosts } from "../support/hosts.ts";
import { localRequest } from "../support/http.ts";

function productTotal(text: string | null): number {
  return Number.parseInt(text ?? "", 10);
}

test("the availability filter narrows the listing and survives a reload", async ({ page }) => {
  await page.goto(`${hosts.main}/katalog`);
  const total = page.locator("main header [aria-live=polite]");
  const before = productTotal(await total.textContent());
  const filters = page.getByRole("complementary", { name: "Zawężanie" });
  const madeToOrder = filters.getByRole("checkbox", { name: /^Na zamówienie/ });

  await madeToOrder.check();
  await expect(page).toHaveURL(/[?&]dostepnosc=na-zamowienie(&|$)/);
  await expect(madeToOrder).toBeFocused();
  await expect(page.getByRole("navigation", { name: "Aktywne filtry" })).toContainText(
    "Na zamówienie",
  );

  const products = page.getByRole("region", { name: "Produkty" }).getByRole("listitem");
  await expect(products.first()).toBeVisible();
  const after = productTotal(await total.textContent());
  expect(after).toBeGreaterThan(0);
  expect(after).toBeLessThan(before);
  for (const product of await products.all()) {
    await expect(product).toContainText("Na zamówienie");
  }

  await page.reload();
  await expect(madeToOrder).toBeChecked();
  await expect(total).toHaveText(new RegExp(`^${after} `));
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, follow");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    `${hosts.main}/katalog`,
  );

  await page.getByRole("link", { name: "Wyczyść filtry" }).click();
  await expect(page).toHaveURL(`${hosts.main}/katalog`);
  await expect(total).toHaveText(new RegExp(`^${before} `));
});

test("the sitemap of a store lists only its own products", async () => {
  const auto = await localRequest(`${hosts.auto}/sitemap.xml`);
  const toys = await localRequest(`${hosts.toys}/sitemap.xml`);
  const toy = "/p/puzzle-3d-zamek-w-malborku";

  expect(auto.status).toBe(200);
  expect(auto.body).toContain(
    `<loc>${hosts.auto}/p/uchwyt-na-telefon-do-kratki-wentylacyjnej</loc>`,
  );
  expect(auto.body).not.toContain(toy);
  expect(auto.body).toContain(`<loc>${hosts.auto}/regulamin</loc>`);
  expect(toys.body).toContain(`<loc>${hosts.toys}${toy}</loc>`);

  const locations = [...auto.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  expect(locations.length).toBeGreaterThan(2);
  for (const location of locations) {
    expect(location?.startsWith(`${hosts.auto}/`)).toBe(true);
  }

  const robots = await localRequest(`${hosts.auto}/robots.txt`);
  expect(robots.body).toContain(`Sitemap: ${hosts.auto}/sitemap.xml`);
});

test("the mobile filters open without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 390, height: 844 },
  });
  const page = await context.newPage();

  await page.goto(`${hosts.main}/katalog`);
  const drawer = page.locator("main header details");
  await drawer.locator("summary").click();
  await drawer.getByRole("checkbox", { name: /^Na zamówienie/ }).check();
  await drawer.getByRole("button", { name: "Pokaż wyniki" }).click();

  await expect(page).toHaveURL(/[?&]dostepnosc=na-zamowienie(&|$)/);
  await context.close();
});

test("a listing answers on its canonical address only", async ({ page }) => {
  const variant = await localRequest(`${hosts.main}/KATALOG/?sort=name`);

  expect(variant.status).toBe(301);
  expect(variant.headers.location).toBe("/katalog?sort=name");
  expect(variant.headers["cache-control"]).toMatch(/\bno-store\b/);

  await page.goto(`${hosts.main}/k%61talog`);
  await expect(page).toHaveURL(`${hosts.main}/katalog`);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    `${hosts.main}/katalog`,
  );
});

test("the site files revalidate with an entity tag", async () => {
  const first = await localRequest(`${hosts.auto}/sitemap.xml`);

  expect(first.headers["cache-control"]).toBe("public, no-cache");
  expect(first.headers["set-cookie"]).toBeUndefined();
  expect(first.headers.etag).toMatch(/^"[\w-]+"$/);
});
