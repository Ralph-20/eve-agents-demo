import { DemoWorkspace } from "@/components/demo-workspace";
import { MoreGrid } from "@/components/more-grid";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { StackSection } from "@/components/stack-section";
import { resolveSlug } from "@/lib/features";
import { hasModelAuth } from "@/lib/model-auth";
import { sandboxRuntime } from "@/lib/sandbox-config";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const initialTab = resolveSlug(tab);
  const live = hasModelAuth();
  const sandbox = sandboxRuntime();

  return (
    <>
      <SiteHeader />

      <main className="mx-auto max-w-[1120px] px-5 pt-14 sm:px-6 sm:pt-20">
        <h1 className="max-w-3xl text-[34px] leading-[1.1] font-medium tracking-[-0.03em] sm:text-[44px]">
          Build a durable agent with one folder
        </h1>
        <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-fg-secondary">
          eve is Vercel&rsquo;s open-source framework for agents, in beta. An
          agent is a directory: the model goes in{" "}
          <span className="font-mono text-[14px]">agent.ts</span>, the system
          prompt in <span className="font-mono text-[14px]">instructions.md</span>
          , and every capability is a folder. The agent answering below runs from
          this repository. Try the capabilities below live.
        </p>

        <div className="mt-12">
          <DemoWorkspace
            initialTab={initialTab}
            live={live}
            sandbox={sandbox}
          />
        </div>

        <StackSection />

        <MoreGrid />
      </main>

      <SiteFooter />
    </>
  );
}
