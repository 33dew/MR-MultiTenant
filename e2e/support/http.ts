import { request as httpRequest } from "node:http";

export type LocalResponse = {
  status: number;
  body: string;
};

export function localRequest(url: string, method = "GET"): Promise<LocalResponse> {
  const target = new URL(url);

  return new Promise((resolve, reject) => {
    const request = httpRequest(
      {
        host: "127.0.0.1",
        port: target.port === "" ? 80 : Number(target.port),
        path: `${target.pathname}${target.search}`,
        method,
        headers: { Host: target.host, Accept: "application/json, text/html" },
      },
      (response) => {
        const chunks: Buffer[] = [];
        response.on("data", (chunk: Buffer) => chunks.push(chunk));
        response.on("end", () =>
          resolve({
            status: response.statusCode ?? 0,
            body: Buffer.concat(chunks).toString("utf8"),
          }),
        );
      },
    );

    request.setTimeout(5_000, () => request.destroy(new Error(`${method} ${url} timed out`)));
    request.on("error", reject);
    request.end();
  });
}

export async function localJson<T>(url: string): Promise<T> {
  const response = await localRequest(url);

  if (response.status < 200 || response.status >= 300) {
    throw new Error(`GET ${url} answered ${response.status}`);
  }

  return JSON.parse(response.body) as T;
}
