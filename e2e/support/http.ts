import { request as httpRequest, type IncomingHttpHeaders } from "node:http";

export type LocalResponse = {
  status: number;
  headers: IncomingHttpHeaders;
  body: string;
};

export function localRequest(
  url: string,
  method = "GET",
  form?: Record<string, string>,
): Promise<LocalResponse> {
  const target = new URL(url);
  const body = form === undefined ? undefined : new URLSearchParams(form).toString();

  return new Promise((resolve, reject) => {
    const request = httpRequest(
      {
        host: "127.0.0.1",
        port: target.port === "" ? 80 : Number(target.port),
        path: `${target.pathname}${target.search}`,
        method,
        headers: {
          Host: target.host,
          Accept: "application/json, text/html",
          ...(body === undefined
            ? {}
            : {
                "Content-Type": "application/x-www-form-urlencoded",
                "Content-Length": String(Buffer.byteLength(body)),
              }),
        },
      },
      (response) => {
        const chunks: Buffer[] = [];
        response.on("data", (chunk: Buffer) => chunks.push(chunk));
        response.on("end", () =>
          resolve({
            status: response.statusCode ?? 0,
            headers: response.headers,
            body: Buffer.concat(chunks).toString("utf8"),
          }),
        );
      },
    );

    request.setTimeout(5_000, () => request.destroy(new Error(`${method} ${url} timed out`)));
    request.on("error", reject);
    request.end(body);
  });
}

export async function localJson<T>(url: string): Promise<T> {
  const response = await localRequest(url);

  if (response.status < 200 || response.status >= 300) {
    throw new Error(`GET ${url} answered ${response.status}`);
  }

  return JSON.parse(response.body) as T;
}
