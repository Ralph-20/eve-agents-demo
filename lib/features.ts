export type FeatureSlug =
  | "directory"
  | "tools"
  | "approvals"
  | "durability"
  | "sandbox"
  | "subagents";

export type Feature = {
  slug: FeatureSlug;
  /** Two-digit card number, e.g. "01". */
  number: string;
  title: string;
  /** One-line card teaser. */
  teaser: string;
  /** Matching page on eve.dev/docs for this capability. */
  docsUrl: string;
};

export const FEATURES: readonly Feature[] = [
  {
    slug: "directory",
    number: "01",
    title: "An agent is a directory",
    teaser:
      "agent.ts picks the model, instructions.md is the system prompt, and every capability is a folder eve discovers.",
    docsUrl: "https://eve.dev/docs/project-structure",
  },
  {
    slug: "tools",
    number: "02",
    title: "Typed tools",
    teaser:
      "One file per tool, a zod input schema, and your own code in your own runtime — the model only chooses when to call it.",
    docsUrl: "https://eve.dev/docs/tools",
  },
  {
    slug: "approvals",
    number: "03",
    title: "Human-in-the-loop approvals",
    teaser:
      "A gated tool call parks the turn until someone approves it, and the pause costs no compute while it waits.",
    docsUrl: "https://eve.dev/docs/human-in-the-loop",
  },
  {
    slug: "durability",
    number: "04",
    title: "Durable sessions",
    teaser:
      "Drop the stream mid-turn and re-attach: every turn is a checkpointed workflow, so the server finishes without you.",
    docsUrl: "https://eve.dev/docs/concepts/execution-model-and-durability",
  },
  {
    slug: "sandbox",
    number: "05",
    title: "A sandbox for code the model writes",
    teaser:
      "Code the model writes runs in an isolated sandbox that holds none of your environment — and no path back into it.",
    docsUrl: "https://eve.dev/docs/sandbox",
  },
  {
    slug: "subagents",
    number: "06",
    title: "Subagents",
    teaser:
      "Delegate to a specialist with its own instructions and its own clean context. Routing is a description sentence.",
    docsUrl: "https://eve.dev/docs/subagents",
  },
] as const;

export const DEFAULT_SLUG: FeatureSlug = "directory";

export function resolveSlug(value: string | undefined | null): FeatureSlug {
  const match = FEATURES.find((f) => f.slug === value);
  return match ? match.slug : DEFAULT_SLUG;
}

export function getFeature(slug: FeatureSlug): Feature {
  const match = FEATURES.find((f) => f.slug === slug);
  if (!match) throw new Error(`Unknown feature slug: ${slug}`);
  return match;
}
