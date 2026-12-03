export function storeHostFromRequest(request: Request): string {
  return new URL(request.url).hostname.replace(/\.$/, "");
}
