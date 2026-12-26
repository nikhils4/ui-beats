import {
  BookOpen,
  FileText,
  Heart,
  PanelLeft,
  type LucideIcon,
} from "lucide-react";

/**
 * Who backs UI Beats, and what backing it gets a company.
 *
 * Client-safe, like `config/categories.ts`: the footer is a client component
 * and reads the same list the sponsors page does.
 *
 * `BACKERS` holds every credit line the site shows. Only entries with
 * `accepted: true` are real backing (a company that took the project into its
 * open source programme, or supports it directly) and only those go on the
 * sponsors page's wall. The rest are credits a programme requires before it
 * will review an application. Using a free tier is neither. A logo wall that
 * includes every tool in the stack tells the next company that a place on it
 * is worth nothing.
 */

export interface Backer {
  name: string;
  /** How the backing is described, e.g. "Supported by". */
  role: string;
  href: string;
  /** A logo file under `public/`, shown beside the name where there is room. */
  logo?: string;
  /**
   * Show the logo white on the dark theme. For marks drawn in a dark brand
   * colour, which would otherwise vanish against the dark background.
   */
  darkLogoWhite?: boolean;
  /**
   * Whether the company has actually taken the project on. Only accepted
   * backers go on the sponsors page's wall and in the docs sidebar. The credit
   * line in the footer and README shows either way, because some programmes
   * require it before they will review an application.
   */
  accepted: boolean;
}

/**
 * Companies backing the project.
 *
 * Netlify hosts the site. Its open source plan requires a link reading "This
 * site is powered by Netlify" on the main page, before it reviews an
 * application and for as long as the plan lasts; removing it gets the plan
 * downgraded. The footer carries it on the home page. Not yet accepted:
 * set `accepted` and the date here once Netlify approves the application.
 */
export const BACKERS: Backer[] = [
  {
    name: "Netlify",
    role: "This site is powered by",
    href: "https://www.netlify.com",
    // Simple Icons (CC0), in Netlify's own teal.
    logo: "/backers/netlify.svg",
    accepted: false,
  },
  {
    // Dec 11, 2026: Sentry support confirmed the "Nikhil Singh" organization
    // has been on the Sentry for Good sponsored plan since 2021. UI Beats
    // reports its errors to a project in that organization.
    name: "Sentry",
    role: "Error monitoring sponsored by",
    href: "https://sentry.io",
    // Simple Icons (CC0), in Sentry's own purple.
    logo: "/backers/sentry.svg",
    darkLogoWhite: true,
    accepted: true,
  },
];

export interface BackerPlacement {
  title: string;
  detail: string;
  icon: LucideIcon;
}

/** Where a backer's name appears. The page lists these as the offer. */
export const BACKER_PLACEMENTS: BackerPlacement[] = [
  {
    title: "Site footer",
    detail: "On the home page and the blog, beside the licence.",
    icon: FileText,
  },
  {
    title: "Docs sidebar",
    detail: "Under the component list while the sidebar is open.",
    icon: PanelLeft,
  },
  {
    title: "README",
    detail: "In the Sponsors section of the repository on GitHub.",
    icon: BookOpen,
  },
  {
    title: "This page",
    detail: "Your logo on the wall above, linked to your site.",
    icon: Heart,
  },
];

/** Where a company writes to about backing the project. */
export const SPONSOR_EMAIL = "hello@nikhils.ca";
