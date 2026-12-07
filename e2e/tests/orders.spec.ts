import { expect, type Page, test } from "@playwright/test";
import { signInToAdmin, signInToStore } from "../support/accounts.ts";
import { hosts } from "../support/hosts.ts";
import { subjectsSentTo } from "../support/mailpit.ts";

test.describe.configure({ mode: "serial" });

const guestEmail = `gosc-${Date.now()}@example.com`;
const guestProduct = "Puzzle 3D Zamek w Malborku";
const customerProduct = "Uchwyt MagSafe na deskę rozdzielczą";

let guestOrder = "";
let customerOrder = "";

async function confirmedOrderNumber(page: Page): Promise<string> {
  await expect(
    page.getByRole("heading", { level: 1, name: "Dziękujemy za zamówienie!" }),
  ).toBeVisible();
  const summary = await page.getByText("Numer zamówienia:").textContent();
  const number = /Numer zamówienia:\s*(\S+)\./.exec(summary ?? "")?.[1];

  expect(number).toBeDefined();

  return number ?? "";
}

async function searchOrders(page: Page, number: string): Promise<void> {
  await page.getByLabel("Numer lub e-mail").fill(number);
  await page.getByRole("button", { name: "Filtruj" }).click();
  await expect(page).toHaveURL(new RegExp(`[?&]q=${number}(&|$)`));
}

async function openOrder(page: Page, number: string): Promise<void> {
  await searchOrders(page, number);
  await page.getByRole("link", { name: number, exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: `Zamówienie ${number}` })).toBeVisible();
}

test("a guest buys a toy and gets a confirmation e-mail", async ({ page }) => {
  await page.goto(`${hosts.toys}/`);
  await page
    .getByRole("navigation", { name: "Kategorie" })
    .getByRole("link", { name: "Puzzle 3D" })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: "Puzzle 3D" })).toBeVisible();

  await page.getByRole("link", { name: new RegExp(guestProduct) }).click();
  await expect(page.getByRole("heading", { level: 1, name: guestProduct })).toBeVisible();
  await page.getByRole("button", { name: "Dodaj do koszyka" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Dodano do koszyka." })).toBeVisible();
  await expect(page.getByRole("link", { name: /Koszyk\s*1\s*szt/ })).toBeVisible();

  await page.getByRole("link", { name: /Koszyk\s*1\s*szt/ }).click();
  await expect(page.getByRole("list", { name: "Produkty w koszyku" })).toContainText(guestProduct);
  await page.getByRole("link", { name: "Przejdź do zamówienia" }).click();

  await page.getByLabel("E-mail", { exact: true }).fill(guestEmail);
  await page.getByLabel("Imię i nazwisko").fill("Anna Testowa");
  await page.getByLabel("Ulica i numer").fill("ul. Długa 1");
  await page.getByLabel("Kod pocztowy").fill("80-831");
  await page.getByLabel("Miejscowość").fill("Gdańsk");
  await page.getByRole("button", { name: "Zamawiam z obowiązkiem zapłaty" }).click();
  await expect(
    page.getByText("Zaakceptuj regulamin i politykę prywatności, aby złożyć zamówienie."),
  ).toBeVisible();
  await page.getByRole("checkbox", { name: /Akceptuję regulamin/ }).check();
  await page.getByRole("button", { name: "Zamawiam z obowiązkiem zapłaty" }).click();

  guestOrder = await confirmedOrderNumber(page);
  await expect(page.getByRole("main")).toContainText(guestEmail);

  await expect
    .poll(() => subjectsSentTo(guestEmail), { timeout: 30_000 })
    .toContainEqual(expect.stringContaining(guestOrder));
});

test("a customer orders to a saved address and sees the order in the account", async ({ page }) => {
  await signInToStore(page, hosts.auto);

  await page.goto(`${hosts.auto}/konto/adresy`);
  await page.getByLabel("Imię i nazwisko").fill("Jan Kowalski");
  await page.getByLabel("Ulica i numer").fill("ul. Polna 7");
  await page.getByLabel("Kod pocztowy").fill("00-950");
  await page.getByLabel("Miejscowość").fill("Warszawa");
  await page.getByRole("button", { name: "Dodaj adres" }).click();
  await expect(page.getByRole("link", { name: "Edytuj adres: Jan Kowalski" })).toBeVisible();

  await page.getByRole("searchbox", { name: "Szukaj produktów" }).fill("MagSafe");
  await page.getByRole("searchbox", { name: "Szukaj produktów" }).press("Enter");
  await page.getByRole("link", { name: new RegExp(customerProduct) }).click();
  await expect(page.getByRole("heading", { level: 1, name: customerProduct })).toBeVisible();
  await page.getByRole("button", { name: "Dodaj do koszyka" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Dodano do koszyka." })).toBeVisible();

  await page.getByRole("link", { name: /Koszyk\s*1\s*szt/ }).click();
  await page.getByRole("link", { name: "Przejdź do zamówienia" }).click();
  await expect(page.getByRole("radio", { name: /ul\. Polna 7/ })).toBeChecked();
  await page.getByRole("checkbox", { name: /Akceptuję regulamin/ }).check();
  await page.getByRole("button", { name: "Zamawiam z obowiązkiem zapłaty" }).click();

  customerOrder = await confirmedOrderNumber(page);

  await page.goto(`${hosts.auto}/konto/zamowienia`);
  await expect(
    page
      .getByRole("region", { name: "Zamówienia" })
      .getByRole("link", { name: new RegExp(customerOrder) }),
  ).toBeVisible();
});

test("an admin sees both orders, moves one forward and cancelling the other restocks it", async ({
  page,
}) => {
  expect(guestOrder).not.toBe("");
  expect(customerOrder).not.toBe("");

  await signInToAdmin(page);
  await panelSection(page, "Zamówienia").click();
  await expect(page.getByRole("heading", { level: 1, name: "Zamówienia" })).toBeVisible();

  for (const [number, store] of [
    [guestOrder, "Zabawki"],
    [customerOrder, "Auto gadżety"],
  ] as const) {
    await searchOrders(page, number);
    await expect(page.getByRole("row", { name: new RegExp(number) })).toContainText(store);
  }

  await switchStore(page, "Zabawki", "Zamówienia ze sklepu „Zabawki”, od najnowszych.");
  await searchOrders(page, customerOrder);
  await expect(page.getByText("Brak zamówień spełniających kryteria.")).toBeVisible();

  await switchStore(page, "Wszystkie sklepy", "Zamówienia ze wszystkich sklepów, od najnowszych.");

  await openOrder(page, customerOrder);
  await page.getByRole("button", { name: "Oznacz jako opłacone" }).click();
  await expect(page.getByRole("button", { name: "Rozpocznij realizację" })).toBeVisible();

  await panelSection(page, "Zamówienia").click();
  await openOrder(page, guestOrder);
  const stockBefore = await stockOf(page, guestProduct);

  await panelSection(page, "Zamówienia").click();
  await openOrder(page, guestOrder);
  await page.getByRole("button", { name: "Anuluj zamówienie", exact: true }).click();
  await page.getByRole("button", { name: "Tak, anuluj" }).click();
  await expect(
    page.getByText("To zamówienie jest w statusie końcowym, nie można go już zmienić."),
  ).toBeVisible();

  expect(await stockOf(page, guestProduct)).toBe(stockBefore + 1);
});

async function stockOf(page: Page, product: string): Promise<number> {
  await page.getByRole("link", { name: product }).click();
  await expect(page.getByRole("heading", { level: 1, name: product })).toBeVisible();
  const value = await page.getByLabel("Liczba sztuk", { exact: true }).inputValue();

  return Number(value);
}

function panelSection(page: Page, name: string) {
  return page.getByRole("navigation", { name: "Sekcje panelu" }).getByRole("link", { name });
}

async function switchStore(page: Page, store: string, description: string): Promise<void> {
  await expect(async () => {
    await page.getByLabel("Sklep").selectOption({ label: store });
    await expect(page.getByText(description)).toBeVisible({ timeout: 2_000 });
  }).toPass();
}
