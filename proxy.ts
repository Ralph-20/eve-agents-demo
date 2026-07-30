import { NextResponse, type NextRequest } from "next/server";

/**
 * A per-IP rate limit in front of the agent's HTTP routes.
 *
 * The agent's channel accepts anonymous callers (`agent/channels/eve.ts` uses
 * `none()`), which is what makes this page work for a stranger and also what
 * makes it possible for a stranger to spend our model tokens. Turn-starting
 * requests are the ones that cost money, so those are counted; reading a
 * session's event stream is not.
 *
 * The counter is per-instance and in memory, which is a speed bump rather than
 * a distributed guarantee — enough to stop a loop in a browser tab, not enough
 * to stop a determined botnet. The real backstop for that is a spend cap on the
 * project, which the README asks you to set before deploying a fork.
 *
 * This is Next.js's `proxy` convention, which replaced `middleware` in 16. It
 * still runs ahead of the route `withEve()` adds for the agent service.
 */
const WINDOW_MS = 60_000;
const MAX_TURNS_PER_WINDOW = 10;

const hits = new Map<string, number[]>();

function clientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") ?? "unknown";
}

function isOverLimit(ip: string, now: number): { over: boolean; retryMs: number } {
  const recent = (hits.get(ip) ?? []).filter((at) => now - at < WINDOW_MS);

  if (recent.length >= MAX_TURNS_PER_WINDOW) {
    hits.set(ip, recent);
    return { over: true, retryMs: WINDOW_MS - (now - recent[0]) };
  }

  recent.push(now);
  hits.set(ip, recent);

  // Bound the map so a long-lived instance cannot grow it without limit.
  if (hits.size > 5_000) {
    for (const [key, times] of hits) {
      if (times.every((at) => now - at >= WINDOW_MS)) hits.delete(key);
    }
  }

  return { over: false, retryMs: 0 };
}

export function proxy(request: NextRequest) {
  // Only turn-starting POSTs are metered. GET /stream re-attaches to a turn
  // that was already paid for, and capability 04 re-attaches on purpose.
  if (request.method !== "POST") return NextResponse.next();

  const now = Date.now();
  const { over, retryMs } = isOverLimit(clientIp(request), now);
  if (!over) return NextResponse.next();

  const retryAfterSeconds = Math.max(1, Math.ceil(retryMs / 1000));

  return NextResponse.json(
    {
      error: `Rate limit reached: ${MAX_TURNS_PER_WINDOW} agent turns per minute per IP. Try again in ${retryAfterSeconds}s.`,
      code: "RATE_LIMITED",
    },
    {
      status: 429,
      headers: {
        "retry-after": String(retryAfterSeconds),
        "cache-control": "no-store",
      },
    },
  );
}

export const config = {
  matcher: ["/eve/v1/:path*"],
};
