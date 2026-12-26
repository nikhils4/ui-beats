"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GitHubIcon } from "@/components/icons";
import { SponsorStrip } from "@/components/website/sponsor-strip";
import { siteConfig } from "@/lib/site";

const columns = [
  {
    title: "Docs",
    links: [
      { label: "Introduction", href: "/docs/getting-started/introduction" },
      { label: "Installation", href: "/docs/getting-started/installation" },
      { label: "CLI", href: "/docs/getting-started/cli" },
      { label: "Contribute", href: "/docs/getting-started/contribute" },
    ],
  },
  {
    title: "Components",
    links: [
      { label: "Animation", href: "/docs/animation" },
      { label: "Background", href: "/docs/background" },
      { label: "Card", href: "/docs/card" },
      { label: "Text", href: "/docs/text" },
    ],
  },
  {
    title: "Project",
    links: [
      { label: "Blog", href: "/blogs" },
      { label: "Sponsor", href: "/sponsors" },
      { label: "GitHub", href: siteConfig.links.github, external: true },
      {
        label: "Report an issue",
        href: siteConfig.links.newIssue,
        external: true,
      },
    ],
  },
];

export function Footer() {
  const pathname = usePathname();

  // Docs pages have their own chrome and a right-hand resource rail.
  if (pathname.startsWith("/docs")) return null;

  // No top margin here on purpose. The footer is global chrome, so a margin
  // would sit between it and whatever the page happens to end with. On pages
  // whose last section is full-bleed and tinted (the home page's index, also
  // `bg-muted/20`), that margin rendered as a dark band of page background
  // sandwiched between two tinted blocks. Pages own their bottom spacing.
  return (
    <footer className="border-t bg-muted/20">
      <div className="mx-auto max-w-(--breakpoint-xl) px-4 py-14 md:px-8">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="col-span-2 lg:col-span-1">
            <p className="font-wide text-xl font-extrabold tracking-[-0.04em]">
              {siteConfig.name}
            </p>
            <p className="mt-2 max-w-56 text-sm leading-relaxed text-muted-foreground">
              Animated React components you can copy, paste, or install with the
              shadcn CLI.
            </p>
            <a
              href={siteConfig.links.github}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              <GitHubIcon className="size-4" />
              GitHub
            </a>
          </div>

          {columns.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <p className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
                {column.title}
              </p>
              <ul className="mt-4 space-y-2.5">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      {...("external" in link && link.external
                        ? { target: "_blank", rel: "noopener noreferrer" }
                        : {})}
                      className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        {/* The wordmark as a sign-off, set so large it reads as texture.
            Decorative: the name is already in the column above. */}
        <p
          aria-hidden="true"
          className="mt-16 overflow-hidden text-center font-wide text-[clamp(4.5rem,23.5vw,21.5rem)] leading-[0.82] font-extrabold tracking-[-0.04em] whitespace-nowrap text-foreground/[0.07] select-none"
        >
          UI Beats
        </p>

        {/*
          Three equal tracks with the credits in the middle one, so the
          credits sit on the page's centre line whatever the side texts
          measure. A plain `justify-between` row centred the gap, not the
          credits, which put them visibly right of centre.
        */}
        <div className="mt-10 flex flex-col items-center gap-4 border-t pt-6 text-center text-sm text-muted-foreground lg:grid lg:grid-cols-[1fr_auto_1fr] lg:gap-8 lg:text-left">
          <p className="lg:justify-self-start">
            Crafted by{" "}
            <a
              className="font-medium text-foreground underline-offset-4 hover:underline"
              target="_blank"
              rel="noopener noreferrer"
              href={siteConfig.author.url}
            >
              {siteConfig.author.name}
            </a>
            , for the web.
          </p>
          <SponsorStrip className="justify-center gap-x-6" />
          <p className="lg:justify-self-end">MIT licensed</p>
        </div>
      </div>
    </footer>
  );
}
