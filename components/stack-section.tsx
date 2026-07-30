/**
 * The composition story: eve is not a standalone runtime, it is the framework
 * that ties four Vercel AI primitives together. Each card links to that
 * primitive's docs and, where one exists, to the sibling demo that shows it on
 * its own.
 */
const STACK = [
  {
    name: "AI Gateway",
    role: "Model routing",
    description:
      "One string in agent.ts picks the model. Gateway handles the provider credentials — OIDC on Vercel, so this project ships no provider keys — and can fall back to another model when one is unavailable.",
    docsHref: "https://vercel.com/docs/ai-gateway",
    liveHref: "https://ai-gateway-demo-sigma.vercel.app/",
  },
  {
    name: "AI SDK",
    role: "The model loop",
    description:
      "eve's harness drives the tool-calling loop on top of the AI SDK, which is a peer dependency (ai ^7). The message stream follows the same UIMessage convention, so AI SDK UI parts render an eve turn.",
    docsHref: "https://ai-sdk.dev/docs/introduction",
    liveHref: "https://ai-sdk-demo-dev-success-vtest314.vercel.app",
  },
  {
    name: "Workflows",
    role: "Durability",
    description:
      "Every turn is a durable workflow that checkpoints at each step, on the open-source Workflow SDK — Vercel Workflow once deployed. Work parked on a human approval holds no compute. You never write workflow code.",
    docsHref: "https://vercel.com/docs/workflows",
    liveHref: null,
  },
  {
    name: "Vercel Sandbox",
    role: "Isolation",
    description:
      "Code the model writes runs in a Firecracker microVM when deployed, and in a local bash backend in development — the same agent files either way, chosen by the backend you configure.",
    docsHref: "https://vercel.com/docs/sandbox",
    liveHref: "https://sandbox-demo-dev-success-vtest314.vercel.app",
  },
] as const;

export function StackSection() {
  return (
    <section className="mt-20">
      <h2 className="text-[22px] font-medium tracking-[-0.02em]">
        Built on the Vercel AI stack
      </h2>
      <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-fg-secondary">
        eve is the layer that composes these four primitives into one folder. You
        can use each on its own — each card links to a demo of exactly that —
        but the agent on this page gets all four from the same{" "}
        <span className="font-mono text-[13px]">agent/</span> directory.
      </p>

      <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {STACK.map((item) => (
          <li
            key={item.name}
            className="flex min-w-0 flex-col gap-2 rounded-[12px] border border-line bg-surface p-5"
          >
            <span className="label-mono">{item.role}</span>
            <span className="text-[15px] font-medium tracking-[-0.01em]">
              {item.name}
            </span>
            <p className="flex-1 text-[13px] leading-relaxed text-fg-secondary">
              {item.description}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <a
                href={item.docsHref}
                target="_blank"
                rel="noreferrer"
                className="rounded-[6px] font-mono text-[11px] text-fg-tertiary transition-colors hover:text-fg"
              >
                Docs →
              </a>
              {item.liveHref ? (
                <a
                  href={item.liveHref}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-[6px] font-mono text-[11px] text-blue transition-colors hover:text-fg"
                >
                  See it live →
                </a>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
