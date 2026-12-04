import { expect, test } from "@playwright/test";
import { signInToAdmin } from "../support/accounts.ts";
import { hosts } from "../support/hosts.ts";

test("an admin publishes a new hero heading that only the auto store shows", async ({ page }) => {
  const heading = `Uchwyty na każdą trasę ${Date.now().toString(36)}`;

  await page.goto(hosts.main);
  const mainHeading = (await page.getByRole("heading", { level: 1 }).textContent()) ?? "";

  await signInToAdmin(page);
  await page.goto(`${hosts.admin}/pages`);
  await page
    .getByRole("form", { name: "Strony sklepu" })
    .getByRole("button", { name: "Auto gadżety" })
    .click();
  await page.getByRole("link", { name: "Edytuj: Strona główna" }).click();

  const preview = page.frameLocator("#preview-frame");
  await preview.getByRole("heading", { level: 1 }).click();
  await page.getByRole("textbox", { name: "Tytuł", exact: true }).fill(heading);
  await expect(preview.getByRole("heading", { level: 1, name: heading })).toBeVisible();
  await expect(page.getByRole("status", { name: "Stan zapisu" })).toHaveText("Niezapisane zmiany");

  await page.getByRole("button", { name: "Opublikuj" }).click();
  await expect(page.getByRole("status", { name: "Stan zapisu" })).toHaveText(
    "Opublikowano stronę. Sklep pokazuje ją od teraz.",
  );

  await page.goto(hosts.auto);
  await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();

  await page.goto(hosts.main);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(mainHeading);
});

test("a stale editor tab gets a conflict instead of overwriting the page", async ({ page }) => {
  const suffix = Date.now().toString(36);

  await signInToAdmin(page);
  await page.goto(`${hosts.admin}/pages`);
  await page
    .getByRole("form", { name: "Strony sklepu" })
    .getByRole("button", { name: "Zabawki" })
    .click();
  await page.getByRole("link", { name: "Edytuj: Strona główna" }).click();
  await expect(
    page.frameLocator("#preview-frame").getByRole("heading", { level: 1 }),
  ).toBeVisible();

  const stale = await page.context().newPage();
  await stale.goto(page.url());

  const saveHeading = async (editor: typeof page, heading: string) => {
    const preview = editor.frameLocator("#preview-frame");

    await preview.getByRole("heading", { level: 1 }).click();
    await editor.getByRole("textbox", { name: "Tytuł", exact: true }).fill(heading);
    await expect(preview.getByRole("heading", { level: 1, name: heading })).toBeVisible();
    await editor.getByRole("button", { name: "Zapisz szkic" }).click();
  };

  await saveHeading(page, `Pierwsza karta ${suffix}`);
  await expect(page.getByRole("status", { name: "Stan zapisu" })).toHaveText("Zapisano szkic.");

  await saveHeading(stale, `Druga karta ${suffix}`);
  const conflict = stale.getByRole("alert").filter({ hasText: "Ktoś zmienił tę stronę" });
  await expect(conflict).toBeVisible();

  await conflict.getByRole("button", { name: "Wczytaj aktualną wersję" }).click();
  await expect(conflict).toBeHidden();
  await expect(
    stale
      .frameLocator("#preview-frame")
      .getByRole("heading", { level: 1, name: `Pierwsza karta ${suffix}` }),
  ).toBeVisible();
});

test("an editor keeps its own version when the page reloads behind it", async ({ page }) => {
  const suffix = Date.now().toString(36);

  await signInToAdmin(page);
  await page.goto(`${hosts.admin}/pages`);
  await page
    .getByRole("form", { name: "Strony sklepu" })
    .getByRole("button", { name: "Zabawki" })
    .click();
  await page.getByRole("link", { name: "Edytuj: Strona główna" }).click();
  await expect(
    page.frameLocator("#preview-frame").getByRole("heading", { level: 1 }),
  ).toBeVisible();

  const other = await page.context().newPage();
  await other.goto(page.url());

  const editHeading = async (editor: typeof page, heading: string) => {
    const preview = editor.frameLocator("#preview-frame");

    await preview.getByRole("heading", { level: 1 }).click();
    await editor.getByRole("textbox", { name: "Tytuł", exact: true }).fill(heading);
    await expect(preview.getByRole("heading", { level: 1, name: heading })).toBeVisible();
  };

  await editHeading(other, `Druga karta ${suffix}`);
  await other.getByRole("button", { name: "Zapisz szkic" }).click();
  await expect(other.getByRole("status", { name: "Stan zapisu" })).toHaveText("Zapisano szkic.");

  await page.getByRole("button", { name: "Wycofaj publikację" }).click();
  await expect(page.getByRole("status", { name: "Stan zapisu" })).toHaveText(
    "Wycofano publikację. Sklep pokazuje układ domyślny.",
  );

  await editHeading(page, `Pierwsza karta ${suffix}`);
  await page.getByRole("button", { name: "Zapisz szkic" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Ktoś zmienił tę stronę" })).toBeVisible();

  await other.getByRole("button", { name: "Opublikuj" }).click();
  await expect(other.getByRole("status", { name: "Stan zapisu" })).toHaveText(
    "Opublikowano stronę. Sklep pokazuje ją od teraz.",
  );
});
