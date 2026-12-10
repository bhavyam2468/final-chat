import { db } from "@/db";
import { conversations, messages } from "@/db/schema";
import { and, desc, inArray, isNull, sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  const convs = await db.select({ id: conversations.id, title: conversations.title, updatedAt: conversations.updatedAt, state: conversations.state }).from(conversations).orderBy(desc(conversations.updatedAt)).limit(200);
  if (!convs.length) return Response.json([]);
  // Only the listed chats, and only the first 60 characters of each message: the list needs branch labels,
  // not every message body in the database (this endpoint is polled while a run is going).
  const msgs = await db.select({ id: messages.id, c: messages.conversationId, p: messages.parentId, role: messages.role, content: sql<string>`left(${messages.content}, 60)` })
    .from(messages).where(and(isNull(messages.threadOf), inArray(messages.conversationId, convs.map((c) => c.id))));
  const byConv = new Map<string, typeof msgs>();
  for (const m of msgs) { if (!byConv.has(m.c)) byConv.set(m.c, []); byConv.get(m.c)!.push(m); }
  return Response.json(convs.map((c) => {
    const ms = byConv.get(c.id) || [];
    const hasChild = new Set(ms.map((m) => m.p));
    const by = new Map(ms.map((m) => [m.id, m]));
    const leaves = ms.filter((m) => !hasChild.has(m.id));
    const branches = leaves.length > 1 ? leaves.map((l) => {
      let cur: typeof l | undefined = l; let label = "";
      while (cur && !label) { if (cur.role === "user") label = cur.content; cur = cur.p ? by.get(cur.p) : undefined; }
      return { leafId: l.id, label: label.slice(0, 60) || "Branch" };
    }) : [];
    const { state, ...rest } = c;
    return { ...rest, mode: state?.mode === "general" || state?.mode === "search" ? "general" : "chat", branches };
  }));
}
