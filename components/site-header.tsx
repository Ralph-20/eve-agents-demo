const NAV = [
  { label: "eve.dev", href: "https://eve.dev" },
  { label: "Docs", href: "https://eve.dev/docs" },
  { label: "On Vercel", href: "https://vercel.com/docs/eve" },
  { label: "GitHub", href: "https://github.com/vercel/eve" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-bg/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1120px] items-center justify-between gap-4 px-5 sm:px-6">
        <a
          href="https://eve.dev"
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-2.5 rounded-[6px]"
        >
          <svg
            aria-hidden
            viewBox="0 0 20 18"
            className="h-[15px] w-[17px] fill-fg"
          >
            <path d="M10 0 20 18H0Z" />
          </svg>
          {/* Lowercase is the product's own casing, not a style choice. */}
          <span className="text-[15px] font-medium tracking-[-0.01em]">eve</span>
          {/* Four nav links plus the wordmark do not fit a 390px viewport, and
              the beta framing is carried by the hero and the footer too. */}
          <span className="hidden font-mono text-[10px] text-fg-tertiary sm:inline">
            beta
          </span>
        </a>

        <nav className="flex min-w-0 items-center gap-0.5 sm:gap-1">
          {NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              target="_blank"
              rel="noreferrer"
              className="rounded-[6px] px-1.5 py-1.5 text-[12px] whitespace-nowrap text-fg-secondary transition-colors hover:text-fg sm:px-2.5 sm:text-[13px]"
            >
              {item.label}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}
