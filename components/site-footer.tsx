/**
 * This demo's own source, which the footer link points at.
 *
 * The repository has to exist at this path before the site is public, or the
 * footer link 404s. If it is published somewhere else, this is the one line to
 * change.
 */
export const SOURCE_URL = "https://github.com/Ralph-20/eve-agents-demo";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-line">
      <div className="mx-auto flex max-w-[1120px] flex-col gap-3 px-5 py-8 text-[13px] leading-relaxed text-fg-tertiary sm:flex-row sm:items-start sm:justify-between sm:px-6">
        <div className="flex max-w-2xl flex-col gap-2">
          {/* eve is in public preview and Vercel's own docs label it beta, so
              this page says beta too rather than borrowing eve.dev's unmarked
              framing. Source: vercel.com/docs/eve. */}
          <p>
            Built with{" "}
            <a
              href="https://github.com/vercel/eve"
              target="_blank"
              rel="noreferrer"
              className="rounded-[6px] underline decoration-line underline-offset-2 transition-colors hover:text-fg"
            >
              eve
            </a>
            , an open-source framework from Vercel, currently in{" "}
            <a
              href="https://vercel.com/docs/eve"
              target="_blank"
              rel="noreferrer"
              className="rounded-[6px] underline decoration-line underline-offset-2 transition-colors hover:text-fg"
            >
              beta
            </a>
            . The agent on this page is real: it runs from the{" "}
            <span className="font-mono text-[12px]">agent/</span> directory in
            this repository.
          </p>
          <p>You&rsquo;re interacting with an automated AI agent.</p>
        </div>
        <a
          href={SOURCE_URL}
          target="_blank"
          rel="noreferrer"
          className="shrink-0 rounded-[6px] transition-colors hover:text-fg"
        >
          Source on GitHub →
        </a>
      </div>
    </footer>
  );
}
