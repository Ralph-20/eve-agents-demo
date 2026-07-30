const MORE = [
  {
    title: "Channels",
    description:
      "A channel is how people reach the agent. Slack, Discord, Microsoft Teams, GitHub, Linear, Telegram and Twilio ship as authored channels, each with that platform's own approval UI.",
    href: "https://eve.dev/docs/channels/overview",
  },
  {
    title: "Connections & Vercel Connect",
    description:
      "Mount an MCP server or an OpenAPI service as a connection and its operations become tools. Vercel Connect brokers the OAuth so the token never lands in your prompt.",
    href: "https://eve.dev/docs/connections",
  },
  {
    title: "Schedules",
    description:
      "A file under schedules/ gives the agent recurring work. Deployed on Vercel, eve assembles those into the project's Cron Jobs.",
    href: "https://eve.dev/docs/schedules",
  },
  {
    title: "Evals",
    description:
      "defineEval writes a case, an assertion, or an LLM judge against your agent, and runs it in CI so a prompt change that breaks a behaviour fails the build.",
    href: "https://eve.dev/docs/evals/overview",
  },
  {
    title: "Tracing & instrumentation",
    description:
      "Sessions, turns, model steps and tool calls are OpenTelemetry spans. Register a provider in instrumentation.ts to export them, and eve stamps its own tags on each workflow run either way.",
    href: "https://eve.dev/docs/guides/instrumentation",
  },
  {
    title: "Skills",
    description:
      "A skill is a markdown procedure the agent loads only when it is relevant, which keeps the always-on instructions short. Tab 01 makes the agent load one.",
    href: "https://eve.dev/docs/skills",
  },
  {
    title: "Extensions & integrations",
    description:
      "Extensions package tools, connections, skills and hooks for reuse. `eve add` installs one from eve's catalog or a third-party source, distributed in the shadcn registry format.",
    href: "https://eve.dev/docs/install-integrations",
  },
  {
    title: "Dynamic workflows",
    description:
      "Experimental: let the model plan and fan out work across subagents at runtime, instead of you fixing the delegation order ahead of time.",
    href: "https://eve.dev/docs/guides/dynamic-workflows",
  },
];

export function MoreGrid() {
  return (
    <section className="mt-20">
      <h2 className="text-[22px] font-medium tracking-[-0.02em]">
        More of what eve includes
      </h2>
      <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-fg-secondary">
        These ship with eve and are covered in its docs — they are not wired up
        as live demos on this page.
      </p>

      {/* 8 cards, so 4-up on wide screens leaves no half-empty final row. */}
      <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {MORE.map((item) => (
          <li key={item.title}>
            <a
              href={item.href}
              target="_blank"
              rel="noreferrer"
              className="group flex h-full flex-col gap-2 rounded-[12px] border border-line bg-surface p-5 transition-colors hover:border-line-hover hover:bg-surface-2"
            >
              <span className="flex items-center gap-1.5 text-[14px] font-medium">
                {item.title}
                <span className="text-fg-tertiary transition-colors group-hover:text-blue">
                  →
                </span>
              </span>
              <span className="text-[13px] leading-relaxed text-fg-secondary">
                {item.description}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
