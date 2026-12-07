import { expect, test } from "@playwright/test";
import { hosts } from "../support/hosts.ts";

test("the store links its legal documents in the footer and shows them", async ({ page }) => {
  await page.goto(hosts.auto);

  const footer = page.getByRole("navigation", { name: "Informacje" });
  await expect(footer.getByRole("link")).toHaveText([
    "Regulamin sklepu",
    "Polityka prywatności",
    "Polityka cookies",
    "Zwroty i reklamacje",
    "Dostawa i płatności",
    "Kontakt",
  ]);

  await footer.getByRole("link", { name: "Regulamin sklepu" }).click();
  await expect(page).toHaveURL(`${hosts.auto}/regulamin`);
  await expect(page.getByRole("heading", { level: 1, name: "Regulamin sklepu" })).toBeVisible();
  await expect(page.getByRole("main")).toContainText("Sklep internetowy Auto gadżety");
  await expect(page.getByRole("main")).toContainText("Wersja 1");
});
