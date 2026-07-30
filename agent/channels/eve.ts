import { none } from "eve/channels/auth";
import { eveChannel } from "eve/channels/eve";

/**
 * The HTTP channel this site's browser UI talks to, at `/eve/v1/*`.
 *
 * eve fails closed by default. With this file absent, the channel would run
 * `[vercelOidc(), localDev()]`, which admits the local CLI and Vercel-internal
 * callers and 401s every other browser request — correct for a real product,
 * fatal for a public demo where the whole point is that anyone can press the
 * button. `none()` accepts anonymous traffic, and eve requires you to say so
 * explicitly rather than inferring it.
 *
 * `none()` also means anyone who finds this URL can spend our model tokens, so
 * it is only defensible alongside the mitigations this repo actually ships:
 *
 *  - preset prompts only — no free-text input reaches the model anywhere
 *  - a per-IP rate limit in front of these routes (see `middleware.ts`)
 *  - token budgets per session in `agent/agent.ts`
 *  - a 2-vCPU sandbox with egress denied (see `agent/sandbox.ts`)
 *
 * Do not copy this file into an agent that touches anything private.
 */
export default eveChannel({
  auth: [none()],
});
