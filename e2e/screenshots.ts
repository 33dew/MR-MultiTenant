import { mkdir, writeFile } from "node:fs/promises";
import { type Browser, type BrowserContextOptions, chromium, type Page } from "@playwright/test";
import { adminAccount } from "./support/accounts.ts";
import { hosts } from "./support/hosts.ts";

const output = new URL("../docs/screenshots/", import.meta.url);
const desktop: BrowserContextOptions = {
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
};
const phone: BrowserContextOptions = {
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
};
const product = { name: "Smok przegubowy Ognik", slug: "smok-przegubowy-ognik" };
const secondProduct = "doniczka-geometryczna-hex-12-cm";

async function settle(page: Page): Promise<void> {
  await page.waitForLoadState("networkidle");
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      Array.from(document.images)
        .filter((image) => !image.complete && image.loading !== "lazy")
        .map((image) => image.decode().catch(() => null)),
    );
  });
}

async function toWebp(browser: Browser, png: Buffer): Promise<Buffer> {
  const page = await browser.newPage();
  const dataUrl = await page.evaluate(async (source) => {
    const image = new Image();
    image.src = `data:image/png;base64,${source}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    canvas.getContext("2d")?.drawImage(image, 0, 0);

    return canvas.toDataURL("image/webp", 0.86);
  }, png.toString("base64"));
  await page.close();

  return Buffer.from(dataUrl.slice(dataUrl.indexOf(",") + 1), "base64");
}

async function shoot(browser: Browser, page: Page, name: string, fullPage = false): Promise<void> {
  await settle(page);
  const png = await page.screenshot({ fullPage, animations: "disabled", caret: "hide" });
  const file = new URL(`${name}.webp`, output);
  await writeFile(file, await toWebp(browser, png));
  console.log(`docs/screenshots/${name}.webp`);
}

async function context(
  browser: Browser,
  options: BrowserContextOptions,
  colorScheme: "light" | "dark" = "light",
) {
  const created = await browser.newContext({
    ...options,
    colorScheme,
    locale: "pl-PL",
    reducedMotion: "reduce",
  });

  return created.newPage();
}

async function addToCart(page: Page, slug: string): Promise<void> {
  await page.goto(`${hosts.main}/p/${slug}`);
  await settle(page);
  await page.getByRole("button", { name: "Dodaj do koszyka" }).click();
  await page.getByRole("status").filter({ hasText: "Dodano do koszyka." }).waitFor();
}

async function storefront(browser: Browser): Promise<void> {
  for (const scheme of ["light", "dark"] as const) {
    const page = await context(browser, desktop, scheme);
    await page.goto(`${hosts.main}/`);
    await shoot(browser, page, `storefront-home-${scheme}`);
    await page.context().close();
  }

  const page = await context(browser, desktop);
  await page.goto(`${hosts.auto}/`);
  await shoot(browser, page, "storefront-niche-home");

  await page.goto(`${hosts.toys}/`);
  await shoot(browser, page, "storefront-toys-home");

  await page.goto(`${hosts.main}/katalog?dostepnosc=na-zamowienie`);
  await shoot(browser, page, "storefront-catalogue-filters");

  await page.goto(`${hosts.main}/p/${product.slug}`);
  await shoot(browser, page, "storefront-product");

  await addToCart(page, product.slug);
  await addToCart(page, secondProduct);
  await page.goto(`${hosts.main}/koszyk`);
  await shoot(browser, page, "storefront-cart");

  await page.getByRole("link", { name: "Przejdź do zamówienia" }).click();
  await page.getByLabel("E-mail", { exact: true }).fill("anna.nowak@example.com");
  await page.getByLabel("Imię i nazwisko").fill("Anna Nowak");
  await page.getByLabel("Ulica i numer").fill("ul. Długa 12/4");
  await page.getByLabel("Kod pocztowy").fill("80-831");
  await page.getByLabel("Miejscowość").fill("Gdańsk");
  await page.getByRole("checkbox", { name: /Akceptuję regulamin/ }).check();
  await page.evaluate(() => window.scrollTo(0, 0));
  await shoot(browser, page, "storefront-checkout");

  await page.getByRole("button", { name: "Zamawiam z obowiązkiem zapłaty" }).click();
  await page.getByRole("heading", { level: 1, name: "Dziękujemy za zamówienie!" }).waitFor();
  await shoot(browser, page, "storefront-confirmation");
  await page.context().close();

  const mobile = await context(browser, phone);
  await mobile.goto(`${hosts.main}/`);
  await shoot(browser, mobile, "storefront-home-phone");
  await mobile.goto(`${hosts.main}/p/${product.slug}`);
  await shoot(browser, mobile, "storefront-product-phone");
  await mobile.context().close();
}

async function admin(browser: Browser): Promise<void> {
  const page = await context(browser, desktop);
  await page.goto(`${hosts.admin}/login`);
  await settle(page);
  await page.getByLabel("E-mail").fill(adminAccount.email);
  await page.getByLabel("Hasło").fill(adminAccount.password);
  await page.getByRole("button", { name: "Zaloguj się" }).click();
  await page.getByRole("navigation", { name: "Sekcje panelu" }).waitFor();
  await shoot(browser, page, "admin-dashboard");

  const section = (name: string) =>
    page.getByRole("navigation", { name: "Sekcje panelu" }).getByRole("link", { name });

  await section("Zamówienia").click();
  await page.getByRole("heading", { level: 1, name: "Zamówienia" }).waitFor();
  await shoot(browser, page, "admin-orders");

  await section("Produkty").click();
  await page.getByRole("link", { name: product.name }).first().click();
  await page.getByRole("heading", { level: 1, name: product.name }).waitFor();
  await shoot(browser, page, "admin-product");

  await page
    .getByRole("figure", { name: "Podgląd wyniku w wyszukiwarce" })
    .scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 200);
  await shoot(browser, page, "admin-product-seo");

  await section("Media").click();
  await page.getByRole("heading", { level: 1, name: "Media" }).waitFor();
  await shoot(browser, page, "admin-media");

  await section("Sklepy").click();
  await page.getByRole("link", { name: "Auto gadżety" }).first().click();
  await page.getByRole("heading", { level: 2, name: /Motyw/ }).waitFor();
  await shoot(browser, page, "admin-store-theme", true);

  await section("Strony").click();
  await page.getByRole("heading", { level: 1, name: "Strony" }).waitFor();

  await page
    .getByRole("form", { name: "Strony sklepu" })
    .getByRole("button", { name: "Auto gadżety" })
    .click();
  await page.getByRole("link", { name: "Edytuj: Strona główna" }).click();
  await page.frameLocator("#preview-frame").getByRole("heading", { level: 1 }).waitFor();
  await shoot(browser, page, "admin-page-editor");
  await page.context().close();
}

await mkdir(output, { recursive: true });
const browser = await chromium.launch();

try {
  await storefront(browser);
  await admin(browser);
} finally {
  await browser.close();
}
