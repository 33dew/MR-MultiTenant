import { expect, test } from "@playwright/test";
import { signInToAdmin } from "../support/accounts.ts";
import { hosts } from "../support/hosts.ts";
import { pngImage } from "../support/images.ts";

test("an admin uploads a photo in the picker, puts it in the hero and the store shows it", async ({
  page,
}) => {
  const alt = `Warsztat z drukarkami ${Date.now().toString(36)}`;

  await signInToAdmin(page);
  await page.goto(`${hosts.admin}/pages`);
  await page
    .getByRole("form", { name: "Strony sklepu" })
    .getByRole("button", { name: "Zabawki" })
    .click();
  await page.getByRole("link", { name: "Edytuj: Strona główna" }).click();

  const preview = page.frameLocator("#preview-frame");
  await preview.getByRole("heading", { level: 1 }).click();
  await page
    .getByRole("button", { name: /^(Wybierz|Zmień)$/ })
    .first()
    .click();

  const picker = page.getByRole("dialog", { name: "Wybierz zdjęcie" });
  await expect(picker).toBeVisible();
  await picker.getByLabel("Przeciągnij zdjęcia tutaj albo wybierz z dysku").setInputFiles({
    name: "warsztat.png",
    mimeType: "image/png",
    buffer: await pngImage(page, 1200, 800, "#1f6f5c"),
  });
  await expect(picker.getByRole("button", { name: "warsztat.png", pressed: true })).toBeVisible();

  await picker.getByRole("textbox", { name: "Opis zdjęcia (alt)" }).fill(alt);
  await picker.getByRole("button", { name: "Zapisz opis" }).click();
  await expect(picker.getByRole("status")).toHaveText("Zapisano opis.");
  await picker.getByRole("button", { name: "Wybierz", exact: true }).click();
  await expect(picker).toBeHidden();
  await page.getByRole("textbox", { name: "Opis zdjęcia (puste: opis z biblioteki)" }).fill("");

  await expect(preview.getByRole("img", { name: alt })).toBeVisible();
  await page.getByRole("button", { name: "Opublikuj" }).click();
  await expect(page.getByRole("status", { name: "Stan zapisu" })).toHaveText(
    "Opublikowano stronę. Sklep pokazuje ją od teraz.",
  );

  await page.goto(hosts.toys);
  const hero = page.getByRole("img", { name: alt });
  await expect(hero).toBeVisible();
  await expect(hero).toHaveAttribute("loading", "eager");
  await expect
    .poll(() => hero.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth))
    .toBeGreaterThan(0);

  await page.goto(`${hosts.admin}/media?q=warsztat.png`);
  await page.getByRole("link", { name: alt }).first().click();
  await page.getByRole("button", { name: "Usuń z biblioteki" }).click();
  await page.getByRole("button", { name: "Tak, usuń" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "w sklepie Zabawki" })).toBeVisible();
});
