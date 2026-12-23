import Link from "next/link";
import { Logo } from "./Logo";
import { Menu } from "./Menu";
import { HeaderNav, TabBar } from "./Nav";
import { SavedLink } from "./Saved";
import { GitHubMark } from "./GitHubMark";
import { Heart } from "./Heart";
import { getSponsor } from "@/lib/sponsor";
import { REPO_URL } from "@/lib/site";
import { ThemeToggle } from "./ThemeToggle";

export function SiteHeader() {
  const sponsor = getSponsor() !== null;
  return (
    <>
      <header className="header-fade sticky top-0 z-40">
        {/* Wider than the page shell, so the whole bar fits. Three columns: name, the
            menu, actions; on wide screens the outer two match, so the menu sits in the
            true centre of the page. */}
        <div className="mx-auto grid h-16 w-full max-w-[1600px] grid-cols-[auto_1fr_auto] items-center gap-3 px-4 sm:gap-4 sm:px-6 xl:grid-cols-[1fr_auto_1fr] 2xl:px-8">
          {/* The site's name first; its maker signs beside it, where there is room. */}
          <div className="flex shrink-0 items-center gap-3">
            <Link href="/" aria-label="Contributable home">
              <Logo large />
            </Link>
            <Link
              href="/about"
              className="group hidden items-center gap-3 text-[13px] whitespace-nowrap xl:inline-flex"
            >
              <span className="bg-hair-strong h-4 w-px" aria-hidden="true" />
              <span>
                <span className="text-ink-3">by </span>
                <span className="text-accent font-semibold transition-opacity group-hover:opacity-80">
                  Gati Varshney
                </span>
              </span>
            </Link>
          </div>
          <nav aria-label="Primary" className="contents">
            <HeaderNav />
            <div className="flex items-center gap-1.5 justify-self-end sm:gap-2">
              <SavedLink />
              {sponsor ? (
                <Link
                  href="/sponsor"
                  aria-label="Sponsor Contributable"
                  title="Sponsor"
                  // A heart alone on phones and where the full menu first appears; the word
                  // joins it wherever there is room.
                  className="sponsor-pill group inline-flex size-9 shrink-0 items-center justify-center gap-2 rounded-full border text-sm font-medium transition-colors sm:w-auto sm:px-3.5 lg:w-9 lg:px-0 xl:w-auto xl:px-3.5"
                >
                  <Heart beat className="size-[18px]" />
                  <span className="hidden sm:inline lg:hidden xl:inline">Sponsor</span>
                </Link>
              ) : null}
              <ThemeToggle />
              <a
                href={REPO_URL}
                target="_blank"
                rel="noreferrer"
                aria-label="Star Contributable on GitHub"
                title="Star on GitHub"
                // Phones have the toast, the home card and the footer; the bar is full.
                // The search button is gone from the bar (Ctrl K and the Menu still open
                // it), which leaves room for a proper GitHub button. Between the widths
                // where "Sponsor" is spelled out and the widest screens it is the mark alone.
                className="border-hair-strong bg-bg-2/70 text-ink hover:border-accent/70 hover:bg-accent-soft/40 hidden h-9 shrink-0 items-center justify-center gap-2 rounded-full border px-3.5 text-sm font-medium transition-colors sm:inline-flex xl:w-9 xl:px-0 2xl:w-auto 2xl:px-3.5"
              >
                <GitHubMark className="size-[17px]" />
                <span className="xl:hidden 2xl:inline">
                  Star<span className="hidden 2xl:inline"> on GitHub</span>
                </span>
              </a>
              <Menu sponsor={sponsor} />
            </div>
          </nav>
        </div>
      </header>
      <TabBar />
    </>
  );
}
