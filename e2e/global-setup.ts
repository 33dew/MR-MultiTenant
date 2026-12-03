import { setTimeout as sleep } from "node:timers/promises";
import { hosts } from "./support/hosts.ts";
import { localRequest } from "./support/http.ts";

async function waitForOk(url: string, attempts = 90): Promise<void> {
  for (let attempt = 1; attempt <= attempts; attempt++) {
    const response = await localRequest(url).catch(() => null);

    if (response !== null && response.status >= 200 && response.status < 400) {
      return;
    }

    await sleep(1_000);
  }

  throw new Error(`${url} is not ready`);
}

export default async function globalSetup(): Promise<void> {
  await Promise.all([
    waitForOk(`${hosts.toys}/`),
    waitForOk(`${hosts.auto}/`),
    waitForOk(`${hosts.admin}/login`),
    waitForOk(`${hosts.mail}/api/v1/info`),
  ]);

  const cleared = await localRequest(`${hosts.mail}/api/v1/messages`, "DELETE");

  if (cleared.status !== 200) {
    throw new Error(`Could not clear Mailpit: ${cleared.status}`);
  }
}
