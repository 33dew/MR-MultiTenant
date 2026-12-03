import { hosts } from "./hosts.ts";
import { localJson } from "./http.ts";

type MailpitSearch = {
  messages: ReadonlyArray<{ Subject: string; To: ReadonlyArray<{ Address: string }> }>;
};

export async function subjectsSentTo(address: string): Promise<string[]> {
  const query = encodeURIComponent(`to:"${address}"`);
  const result = await localJson<MailpitSearch>(`${hosts.mail}/api/v1/search?query=${query}`);

  return result.messages.map((message) => message.Subject);
}
