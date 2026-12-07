import { hosts } from "./hosts.ts";
import { localJson } from "./http.ts";

type MailpitSearch = {
  messages: ReadonlyArray<{ ID: string; Subject: string; To: ReadonlyArray<{ Address: string }> }>;
};

type MailpitMessage = { Text: string };

export type MailpitHeaders = Record<string, readonly string[]>;

export async function subjectsSentTo(address: string): Promise<string[]> {
  const query = encodeURIComponent(`to:"${address}"`);
  const result = await localJson<MailpitSearch>(`${hosts.mail}/api/v1/search?query=${query}`);

  return result.messages.map((message) => message.Subject);
}

export async function messageTo(
  address: string,
  subject: string,
): Promise<{ id: string; text: string } | null> {
  const query = encodeURIComponent(`to:"${address}" subject:"${subject}"`);
  const result = await localJson<MailpitSearch>(`${hosts.mail}/api/v1/search?query=${query}`);
  const latest = result.messages[0];

  if (latest === undefined) {
    return null;
  }

  const message = await localJson<MailpitMessage>(`${hosts.mail}/api/v1/message/${latest.ID}`);

  return { id: latest.ID, text: message.Text };
}

export function messageHeaders(id: string): Promise<MailpitHeaders> {
  return localJson<MailpitHeaders>(`${hosts.mail}/api/v1/message/${id}/headers`);
}
