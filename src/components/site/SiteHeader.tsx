import Link from "next/link";
import { Logo } from "./Logo";
import { Menu } from "./Menu";
import { HeaderNav, TabBar } from "./Nav";
import { SavedLink } from "./Saved";
import { Heart } from "./Heart";
import { getSponsor } from "@/lib/sponsor";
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
              <Menu sponsor={sponsor} />
            </div>
          </nav>
        </div>
      </header>
      <TabBar />
    </>
  );
}
