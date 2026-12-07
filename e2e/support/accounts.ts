import { expect, type Page } from "@playwright/test";
import { hosts } from "./hosts.ts";

export const adminAccount = { email: "admin@multitenant.localhost", password: "password" };
export const customerAccount = { email: "klient@multitenant.localhost", password: "password" };

export async function signInToAdmin(page: Page): Promise<void> {
  await page.goto(`${hosts.admin}/login`);
  await page.getByLabel("E-mail", { exact: true }).fill(adminAccount.email);
  await page.getByLabel("Hasło").fill(adminAccount.password);
  await page.getByRole("button", { name: "Zaloguj się" }).click();
  await expect(page.getByRole("navigation", { name: "Sekcje panelu" })).toBeVisible();
}

export async function signInToStore(page: Page, store: string): Promise<void> {
  await page.goto(`${store}/logowanie`);
  await page.getByLabel("E-mail", { exact: true }).fill(customerAccount.email);
  await page.getByLabel("Hasło").fill(customerAccount.password);
  await page.getByRole("main").getByRole("button", { name: "Zaloguj się" }).click();
  await expect(page.getByRole("link", { name: "Konto", exact: true })).toBeVisible();
}
