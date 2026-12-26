import { BACKERS } from "@/config/sponsors";
import { cn } from "@/lib/utils";

/**
 * The one-line credit for whoever backs the project.
 *
 * Rendered in the site footer, which the home page carries, and in the docs
 * sidebar while it is expanded.
 */
export function SponsorStrip({
  className,
  acceptedOnly = false,
}: {
  className?: string;
  /**
   * Leave out credits that are not backing yet. The footer shows every
   * credit because Netlify's programme requires its line on the main page;
   * the docs sidebar sits beside a "Become a sponsor" link, where a hosting
   * credit would read as sponsorship.
   */
  acceptedOnly?: boolean;
}) {
  const credits = acceptedOnly
    ? BACKERS.filter((backer) => backer.accepted)
    : BACKERS;
  if (credits.length === 0) return null;

  return (
    <ul
      aria-label="Credits"
      className={cn(
        "flex flex-wrap gap-x-4 gap-y-1 text-muted-foreground",
        className,
      )}
    >
      {credits.map((backer) => (
        <li key={backer.name}>
          {/* The whole sentence is the link: Netlify's plan asks for a link
              that reads "This site is powered by Netlify", not one that
              reads "Netlify". */}
          <a
            className="group inline-flex items-center gap-1.5 underline-offset-4 hover:text-foreground"
            target="_blank"
            rel="noopener noreferrer"
            href={backer.href}
          >
            {backer.role}{" "}
            {backer.logo ? (
              // A backer's own file from `public/`, at a size `next/image`
              // would only add a loader round trip to.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={backer.logo}
                alt=""
                className={cn(
                  "h-4 w-auto",
                  backer.darkLogoWhite && "dark:brightness-0 dark:invert",
                )}
              />
            ) : null}
            <span className="font-medium text-foreground group-hover:underline">
              {backer.name}
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
