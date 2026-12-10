import type { NextRequest } from "next/server";

/** Public origin of this app: behind a proxy the forwarded headers are the truth, not req.url. */
export function originOf(req: NextRequest) {
  const proto = req.headers.get("x-forwarded-proto")?.split(",")[0] || new URL(req.url).protocol.replace(":", "");
  const host = req.headers.get("x-forwarded-host")?.split(",")[0] || req.headers.get("host") || new URL(req.url).host;
  return `${proto}://${host}`;
}

const SAFE = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Cross-site request guard for state-changing API calls.
 *
 * The app runs on localhost and its API can run shell commands, Python and the agent. A page on any other
 * site can still send a "simple" POST (text/plain or multipart) to http://localhost:3000 without a CORS
 * preflight, so without this check any website the user visits could start a chat run or run code.
 * Browsers mark those requests with Sec-Fetch-Site; older ones still send an Origin we can compare.
 * Requests without either header (curl, server-side fetch, the mock LLM) are not browser CSRF and pass.
 */
export function crossSiteBlocked(req: Request): boolean {
  if (SAFE.has(req.method)) return false;
  const site = req.headers.get("sec-fetch-site");
  if (site) return site !== "same-origin" && site !== "none";
  const origin = req.headers.get("origin");
  if (!origin) return false;
  if (origin === "null") return true;
  let host: string;
  try { host = new URL(origin).host; } catch { return true; }
  const hosts = [req.headers.get("host"), ...(req.headers.get("x-forwarded-host") || "").split(",")].map((h) => h?.trim()).filter(Boolean);
  return !hosts.includes(host);
}

export const forbidden = () => Response.json({ error: "cross-site request refused" }, { status: 403 });
