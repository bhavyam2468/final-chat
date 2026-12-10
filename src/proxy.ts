import { NextResponse, type NextRequest } from "next/server";
import { crossSiteBlocked, forbidden } from "@/lib/origin";

/** Refuse state-changing API calls from other sites (see crossSiteBlocked). */
export function proxy(req: NextRequest) {
  return crossSiteBlocked(req) ? forbidden() : NextResponse.next();
}

// /api/tikz is called from sandboxed Blocks frames (null origin) and only renders TikZ to SVG.
// /api/workspace/upload does its own check, so large uploads skip the proxy's request-body buffering.
export const config = { matcher: ["/api/((?!tikz$|workspace/upload$).*)"] };
