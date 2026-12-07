import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { signInToAdmin } from "../support/accounts.ts";
import { hosts } from "../support/hosts.ts";
import { localRequest } from "../support/http.ts";
import { messageHeaders, messageTo } from "../support/mailpit.ts";

test.describe.configure({ mode: "serial" });

const email = `newsletter-${Date.now()}@example.com`;
const confirmSubject = "Potwierdź zapis do newslettera Zabawki";
const welcomeSubject = "Zapis do newslettera Zabawki potwierdzony";
const consentText = "Chcę dostawać newsletter sklepu (nowości i promocje)";

async function mailTo(address: string, subject: string) {
  await expect.poll(() => messageTo(address, subject)).not.toBeNull();
  const mail = await messageTo(address, subject);

  if (mail === null) {
    throw new Error(`No "${subject}" mail for ${address}`);
  }

  return mail;
}

function linkIn(text: string, path: string): string {
  const match = text.match(new RegExp(`https?://[^\\s)\\]]+${path}\\?token=[A-Za-z0-9.]+`));

  if (match === null) {
    throw new Error(`No ${path} link in the mail`);
  }

  return match[0];
}

test("a shopper signs up in the footer and confirms the subscription from the mail", async ({
  page,
}) => {
  await page.goto(hosts.toys);

  const signup = page.getByRole("region", { name: "Newsletter" }).last();
  await signup.getByRole("textbox", { name: "Adres e-mail" }).fill(email);
  await signup.getByRole("button", { name: "Zapisz się" }).click();
  await expect(signup.getByRole("status")).toContainText("Sprawdź skrzynkę");

  const confirmation = await mailTo(email, confirmSubject);
  expect(confirmation.text).toContain(consentText);
  await page.goto(linkIn(confirmation.text, "/newsletter/potwierdz"));
  await expect(page.getByRole("main")).toContainText(consentText);
  await page.getByRole("button", { name: "Potwierdzam zapis" }).click();
  await expect(page.getByRole("main")).toContainText("Zapis potwierdzony");
  await expect(page.getByRole("main")).not.toContainText(email);

  const welcome = await mailTo(email, welcomeSubject);
  const headers = await messageHeaders(welcome.id);
  const oneClick = headers["List-Unsubscribe"]?.[0]?.replace(/^<|>$/g, "") ?? "";

  expect(headers["List-Unsubscribe-Post"]).toEqual(["List-Unsubscribe=One-Click"]);
  expect(oneClick).toContain("/newsletter/wypisz/jednym-kliknieciem?token=");
  expect(linkIn(welcome.text, "/newsletter/wypisz")).toContain(hosts.toys);

  expect((await localRequest(oneClick, "POST")).status).toBe(400);

  const unsubscribed = await localRequest(oneClick, "POST", { "List-Unsubscribe": "One-Click" });
  expect(unsubscribed.status).toBe(200);
});

test("the admin sees the subscriber's status and exports the list as CSV", async ({ page }) => {
  await signInToAdmin(page);
  await page.goto(`${hosts.admin}/newsletter`);
  await page
    .getByRole("form", { name: "Subskrybenci sklepu" })
    .getByRole("button", { name: "Zabawki" })
    .click();
  await page.getByRole("searchbox", { name: "Szukaj po adresie e-mail" }).fill(email);
  await page.getByRole("button", { name: "Szukaj" }).click();

  const row = page.getByRole("row").filter({ hasText: email });
  await expect(row).toContainText("Wypisany");
  await expect(row).toContainText("Formularz");

  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Eksportuj CSV" }).click();
  const csv = await readFile(await (await download).path(), "utf8");

  expect(csv).toContain("email,status,source");
  expect(csv).toContain(`${email},unsubscribed,form`);
});

test("the newsletter page signs up without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  const address = `bez-js-${Date.now()}@example.com`;

  await page.goto(`${hosts.toys}/newsletter`);
  await page.getByRole("main").getByRole("textbox", { name: "Adres e-mail" }).fill(address);
  await page.getByRole("main").getByRole("button", { name: "Zapisz się" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Sprawdź skrzynkę" })).toBeVisible();
  await mailTo(address, confirmSubject);

  await context.close();
});
