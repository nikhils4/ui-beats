import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GitHubIcon } from "@/components/icons";
import { BACKERS } from "@/config/sponsors";
import { siteConfig } from "@/lib/site";
import { cn } from "@/lib/utils";

/**
 * Closing call to action, and the home page's credit to its backers.
 *
 * A server component with no client JavaScript of its own. The backers row
 * shows only companies that have actually taken the project on
 * (`accepted: true`), the same rule as the sponsors wall, and links there.
 */
export function FinalCta({ componentCount }: { componentCount: number }) {
  const backers = BACKERS.filter((backer) => backer.accepted);

  return (
    <section className="relative overflow-hidden border-t border-border/60">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute top-full left-1/2 h-[26rem] w-[56rem] -translate-x-1/2 -translate-y-1/2 rounded-[100%] bg-brand/15 blur-[140px]" />
      </div>

      <div className="relative mx-auto max-w-(--breakpoint-xl) px-4 py-24 md:px-8 md:py-32">
        <p className="flex items-center gap-3 eyebrow">
          <span className="text-foreground">05</span>
          <span aria-hidden="true" className="h-px w-8 bg-border" />
          Start here
        </p>
        <h2 className="mt-6 font-wide text-[clamp(2.2rem,6.2vw,5.6rem)] leading-[0.92] font-black tracking-[-0.045em] uppercase">
          Drop the{" "}
          <span className="text-signal-gradient pb-[0.08em]">needle.</span>
        </h2>
        <p className="mt-6 max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">
          Install one, read it, change it. If it does not fit, delete it. It is
          only a file, and there are {componentCount} to pick from.
        </p>

        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          <Button
            size="lg"
            asChild
            className="gap-2 rounded-full px-6 shadow-brand"
          >
            <Link href="/docs/getting-started/installation">
              Get started
              <ArrowRight className="size-4" />
            </Link>
          </Button>
          <Button
            size="lg"
            variant="outline"
            asChild
            className="gap-2 rounded-full px-6"
          >
            <a
              href={siteConfig.links.github}
              target="_blank"
              rel="noopener noreferrer"
            >
              <GitHubIcon className="size-4" />
              Star on GitHub
            </a>
          </Button>
        </div>

        <div className="mt-20 flex flex-col gap-4 border-t border-border/70 pt-8 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
            <span className="eyebrow">Backed by</span>
            {backers.map((backer) => (
              <a
                key={backer.name}
                href={backer.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm font-semibold text-foreground/80 transition-colors hover:text-foreground"
              >
                {backer.logo ? (
                  // A backer's own file from `public/`, at a size `next/image`
                  // would only add a loader round trip to.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={backer.logo}
                    alt=""
                    className={cn(
                      "h-5 w-auto",
                      backer.darkLogoWhite && "dark:brightness-0 dark:invert",
                    )}
                  />
                ) : null}
                {backer.name}
              </a>
            ))}
          </div>
          <Link
            href="/sponsors"
            className="eyebrow text-foreground/70 transition-colors hover:text-foreground"
          >
            Back UI Beats <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
