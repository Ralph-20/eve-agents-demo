import type { NextConfig } from "next";
import { withEve } from "eve/next";

const nextConfig: NextConfig = {};

/**
 * Mounts the agent in `agent/` inside this Next.js project: one repository, one
 * `pnpm dev` (which boots the eve dev server as a child), one Vercel deploy,
 * two runtime services. The browser only ever talks to this origin, at
 * `/eve/v1/*`, so there is no CORS to configure and no agent URL to keep in an
 * env var.
 *
 * `withEve` inserts its route to the eve service ahead of filesystem routing
 * but behind the routes Next.js already registered, so `middleware.ts` still
 * runs first and its rate limit still applies.
 */
export default withEve(nextConfig);
