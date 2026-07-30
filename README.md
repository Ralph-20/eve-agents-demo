# eve agents demo

A live demo of [eve](https://github.com/vercel/eve) — Vercel's open-source,
filesystem-first framework for durable agents, currently in
[beta](https://vercel.com/docs/eve). One page, six capabilities, and a real
agent running from the `agent/` directory in this repository.

The demo is deliberately built as **one project with two runtime services**:
`withEve()` from `eve/next` mounts the eve agent inside this Next.js app, so
`pnpm dev` boots both and a single Vercel deploy ships both. The browser only
ever talks to this origin, at `/eve/v1/*`.

## Run it

```bash
pnpm install
pnpm dev          # Next.js + the eve dev server
```

Open http://localhost:3000. With no model credential configured the page still
works end to end: every capability plays a labelled **MOCK** event stream rather
than showing an error or an empty panel.

### Model access

Requests reach a model through the [Vercel AI
Gateway](https://vercel.com/docs/ai-gateway), so there are no provider keys in
this project. Pick one of:

- **`AI_GATEWAY_API_KEY`** — create a key in the Vercel dashboard under AI
  Gateway → API keys and put it in `.env.local`. Simplest for local work.
- **OIDC** — `vercel link` then `vercel env pull`, which writes
  `VERCEL_OIDC_TOKEN` into `.env.local`. That token **expires after 12 hours**;
  re-run `vercel env pull` when calls start failing with 401. Deployed on
  Vercel, OIDC is supplied per request automatically and nothing needs setting.

See `.env.example`. `.env*` is gitignored apart from that example, which holds
empty placeholders only.

### Production build

`eve build` has to run before `next build` so the eve runtime's output exists;
`pnpm build` does both in that order. `pnpm start` then boots the eve runtime on
local port `4274` and proxies `/eve/v1/*` to it:

```bash
pnpm build
pnpm start
```

Three things to know when running production mode locally:

- `next start` proxies `/eve/v1/*` to the eve runtime on port `4274` but does not
  reliably bring it up. If `/eve/v1/health` returns a 500 with `ECONNREFUSED
  127.0.0.1:4274`, start the runtime yourself next to it:

  ```bash
  npx eve start --port 4274   # or: PORT=4274 node .output/server/index.mjs
  ```

  `pnpm dev` has no such problem — it boots the eve dev server as a child and
  logs `[eve:dev] server listening at …`.
- When the runtime *is* a child of `next start`, killing Next by its port can
  leave eve behind on `4274`. Stop the whole process tree, and check
  `lsof -ti :4274` if `/eve/v1/health` keeps answering from a server you thought
  you had stopped.
- Set `EVE_NEXT_PRODUCTION_PORT` if something else already owns `4274`.

## This page is public, and every run spends money

The live capabilities call a model, so the demo is built to be safe to leave on
the open internet:

- **Preset prompts only.** There is no free-text input anywhere on the site. The
  only strings that reach the model are the curated presets in each capability.
- **`none()` channel auth, on purpose.** eve's default channel auth
  (`vercelOidc()` + `localDev()`) fails closed and would 401 every browser
  request in production, so `agent/channels/eve.ts` uses `none()` from
  `eve/channels/auth` — the pattern eve's own docs give for a public demo. That
  decision is what makes the mitigations above and below mandatory rather than
  optional.
- **Per-IP rate limit** in front of `/eve/v1/*`, returning a 429 the UI renders
  inline.
- **Tight caps in `agent.ts`**: a small step budget, a cheap fast default model,
  and compaction left on.
- **Sandbox limits**: 2 vCPUs and a restrictive egress policy, with no
  bootstrap or seed files (those would trigger a sandbox-template prewarm during
  the Vercel build, and a prewarm failure fails the deploy).
- **Fresh, short sessions.** Each run opens its own session; nothing is held
  open. A turn parked on a human approval holds no compute at all — that is the
  point of capability 03.

If you fork this and deploy it, also set up [Spend
Management](https://vercel.com/docs/spend-management) with an alert or a hard
cap on the project. `none()` means anyone who finds the URL can spend your
tokens.

## Layout

```text
agent/            the eve agent — this is the product being demonstrated
├── agent.ts          model + token limits
├── instructions.md   always-on system prompt
├── sandbox.ts        where code the model writes runs
├── channels/eve.ts   HTTP API auth
├── skills/           loaded on demand, via load_skill
├── tools/            one file per tool; two are gated on approval
└── subagents/        a declared specialist
app/              the Next.js page
components/       workspace UI; one component per capability
lib/              feature registry, event projection, client, fixtures
proxy.ts          the per-IP rate limit in front of /eve/v1/*
```

Two files are mirrors of others and have to be changed in pairs:
`lib/agent-source.ts` holds the code excerpts shown in each capability's code
box, and `lib/sandbox-config.ts` holds the backend and resource values from
`agent/sandbox.ts` (`/eve/v1/info` reports that a sandbox module exists, but not
which backend it resolved to). A code box that disagrees with the running agent
is worse than no code box.

## The rest of the stack

eve composes four Vercel primitives, each of which has its own demo:

| Primitive                                                    | Role in eve                                      |
| ------------------------------------------------------------ | ------------------------------------------------ |
| [AI Gateway](https://vercel.com/docs/ai-gateway)             | one string in `agent.ts` picks the model         |
| [AI SDK](https://ai-sdk.dev/docs/introduction)               | the model loop under eve's harness (`ai` ^7)     |
| [Workflows](https://vercel.com/docs/workflows)               | every turn is a durable, checkpointed workflow   |
| [Vercel Sandbox](https://vercel.com/docs/sandbox)            | where code the model writes actually runs        |
