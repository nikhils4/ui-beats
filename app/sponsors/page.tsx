import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Mail, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BorderBeam } from "@/components/demo/component/border-beam";
import { BACKER_PLACEMENTS, BACKERS, SPONSOR_EMAIL } from "@/config/sponsors";
import { getRegistry } from "@/lib/registry";
import { absoluteUrl, siteConfig } from "@/lib/site";
import { formatCompactNumber, getGithubStarsCount } from "@/lib/utils";

const description =
  "Back UI Beats, an open source library of animated React components, with your product, service or support, and put your name in front of the people building with it.";

export const metadata: Metadata = {
  title: "Sponsors",
  description,
  alternates: { canonical: absoluteUrl("/sponsors") },
  openGraph: {
    title: `Sponsors · ${siteConfig.name}`,
    description,
    url: absoluteUrl("/sponsors"),
    siteName: siteConfig.name,
    type: "website",
  },
};

/** The logo wall always ends with at least one open slot, and fills a row. */
const WALL_SIZE = 4;

const MAILTO = `mailto:${SPONSOR_EMAIL}?subject=${encodeURIComponent(
  "Backing UI Beats",
)}`;

const eyebrow = "text-xs font-semibold tracking-[0.2em] text-brand uppercase";

/**
 * The page a company is sent to when it is asked to back the project.
 *
 * No prices: backing is arranged by email, in kind or otherwise. Everything
 * shown is read from `config/sponsors.ts` or measured, because hand-typed
 * figures go stale and stale numbers are what a company checking the pitch
 * will catch.
 */
export default async function SponsorsPage() {
  const stars = await getGithubStarsCount("nikhils4/ui-beats");
  const componentCount = getRegistry().length;
  // Only companies that have actually taken the project on. A credit a
  // programme requires before it reviews an application is not backing yet.
  const wall = BACKERS.filter((backer) => backer.accepted);
  const openSlots = Math.max(1, WALL_SIZE - wall.length);

  return (
    <main>
      <section className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
        >
          <div className="absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_55%_45%_at_50%_35%,black,transparent)] opacity-[0.3]" />
          <div className="absolute top-[-14rem] left-1/2 size-[34rem] -translate-x-1/2 rounded-full bg-brand/15 blur-[120px]" />
        </div>

        <div className="relative mx-auto flex max-w-3xl flex-col items-center px-6 pt-20 pb-16 text-center md:pt-28">
          <p className="rounded-full border border-border/70 bg-card/60 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur">
            Open source · MIT licensed
          </p>
          <h1 className="mt-7 pb-[0.12em] text-5xl leading-[1.05] font-extrabold tracking-[-0.03em] text-balance sm:text-6xl">
            Back <span className="text-gradient">UI Beats</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-balance text-muted-foreground">
            Back UI Beats with your product, your services or direct support,
            and put your name in front of the people building React interfaces
            with it.
          </p>

          <div className="mt-8 flex w-full flex-col items-center gap-3 sm:w-auto sm:flex-row">
            <Button
              size="lg"
              asChild
              className="w-full gap-2 shadow-brand sm:w-auto"
            >
              <a href={MAILTO}>
                <Mail className="size-4" />
                Become a backer
              </a>
            </Button>
            <Button
              size="lg"
              variant="outline"
              asChild
              className="w-full gap-2 sm:w-auto"
            >
              <Link href="/docs/getting-started/introduction">
                See the components
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>

          <dl className="mt-12 grid w-full max-w-lg auto-cols-fr grid-flow-col divide-x divide-border/60 rounded-2xl border bg-card/60 py-5 shadow-subtle backdrop-blur">
            {/* The label has to come first in the DOM for each pair to be a
                valid definition; the reverse puts the number back on top. */}
            <div className="flex flex-col-reverse px-2">
              <dt className="text-sm text-muted-foreground">components</dt>
              <dd className="text-3xl font-bold tracking-tight">
                {componentCount}
              </dd>
            </div>
            {/* The helper returns 0 when GitHub cannot be reached, which is
                not a number to show anyone. */}
            {stars > 0 ? (
              <div className="flex flex-col-reverse px-2">
                <dt className="text-sm text-muted-foreground">GitHub stars</dt>
                <dd className="text-3xl font-bold tracking-tight">
                  {formatCompactNumber(stars)}
                </dd>
              </div>
            ) : null}
            <div className="flex flex-col-reverse px-2">
              <dt className="text-sm text-muted-foreground">licensed</dt>
              <dd className="text-3xl font-bold tracking-tight">MIT</dd>
            </div>
          </dl>
        </div>
      </section>

      <section
        aria-labelledby="backers"
        className="border-t border-border/60 bg-muted/20"
      >
        <div className="mx-auto max-w-(--breakpoint-xl) px-4 py-20 md:px-8">
          <p className={eyebrow}>Backed by</p>
          <h2
            id="backers"
            className="mt-3 text-3xl font-bold tracking-[-0.03em] text-balance sm:text-4xl"
          >
            {wall.length > 0
              ? "The companies keeping it running"
              : "Be the first company on the wall"}
          </h2>

          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {wall.map((backer) => (
              <li key={backer.name}>
                <a
                  href={backer.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex h-full flex-col items-center justify-center gap-4 rounded-2xl border bg-card px-6 py-10 text-center shadow-subtle transition-colors hover:border-brand/40"
                >
                  {backer.logo ? (
                    // A backer's own file from `public/`, at a size
                    // `next/image` would only add a loader round trip to.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={backer.logo}
                      alt=""
                      className={
                        backer.darkLogoWhite
                          ? "h-12 w-auto dark:brightness-0 dark:invert"
                          : "h-12 w-auto"
                      }
                    />
                  ) : null}
                  <span>
                    <span className="block text-lg font-semibold">
                      {backer.name}
                    </span>
                    <span className="mt-1 block text-sm text-muted-foreground">
                      {backer.role} {backer.name}
                    </span>
                  </span>
                </a>
              </li>
            ))}
            {Array.from({ length: openSlots }, (_, index) => {
              const slot = (
                <>
                  <span className="flex size-12 items-center justify-center rounded-full border border-dashed border-current">
                    <Plus aria-hidden="true" className="size-5" />
                  </span>
                  <span>
                    <span className="block text-lg font-semibold">
                      Your logo here
                    </span>
                    <span className="mt-1 block text-sm">
                      Write to {SPONSOR_EMAIL}
                    </span>
                  </span>
                </>
              );
              const box =
                "flex h-full flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-border px-6 py-10 text-center text-muted-foreground";

              // The first open slot is the link. The rest only fill the row
              // on wide screens, so they are hidden on phones and from
              // assistive tech rather than repeating the same link.
              return index === 0 ? (
                <li key="open-0">
                  <a
                    href={MAILTO}
                    className={`${box} transition-colors hover:border-brand/50 hover:text-foreground`}
                  >
                    {slot}
                  </a>
                </li>
              ) : (
                <li
                  key={`open-${index}`}
                  aria-hidden="true"
                  className="hidden lg:block"
                >
                  <div className={box}>{slot}</div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section
        aria-labelledby="placements"
        className="border-t border-border/60"
      >
        <div className="mx-auto max-w-(--breakpoint-xl) px-4 py-20 md:px-8">
          <p className={eyebrow}>Where you are credited</p>
          <h2
            id="placements"
            className="mt-3 max-w-2xl text-3xl font-bold tracking-[-0.03em] text-balance sm:text-4xl"
          >
            Your name where React developers already look
          </h2>

          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {BACKER_PLACEMENTS.map((placement) => (
              <li
                key={placement.title}
                className="rounded-2xl border bg-card p-6 shadow-subtle"
              >
                <span className="flex size-10 items-center justify-center rounded-lg border border-brand/20 bg-brand-subtle text-brand">
                  <placement.icon aria-hidden="true" className="size-5" />
                </span>
                <h3 className="mt-5 text-lg font-semibold tracking-tight">
                  {placement.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {placement.detail}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="border-t border-border/60">
        <div className="mx-auto max-w-(--breakpoint-xl) px-4 py-20 md:px-8">
          <BorderBeam
            className="mx-auto max-w-3xl rounded-2xl"
            duration={9}
            arc={120}
            borderWidth={1}
          >
            <div className="px-6 py-16 text-center sm:px-12">
              <h2 className="text-3xl font-bold tracking-[-0.03em] text-balance sm:text-4xl">
                Put your logo on the wall
              </h2>
              <p className="mx-auto mt-4 max-w-md leading-relaxed text-balance text-muted-foreground">
                Tell us what you would like to support. Your logo goes live with
                the next deploy.
              </p>
              <Button
                size="lg"
                asChild
                className="mt-8 w-full gap-2 shadow-brand sm:w-auto"
              >
                <a href={MAILTO}>
                  <Mail className="size-4" />
                  {SPONSOR_EMAIL}
                </a>
              </Button>
            </div>
          </BorderBeam>
        </div>
      </section>
    </main>
  );
}
