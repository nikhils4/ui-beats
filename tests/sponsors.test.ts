import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { BACKER_PLACEMENTS, BACKERS, SPONSOR_EMAIL } from "@/config/sponsors";

const ROOT = path.resolve(__dirname, "..");

describe("backers", () => {
  it("links every backer to an https URL", () => {
    for (const backer of BACKERS) {
      expect(backer.href, backer.name).toMatch(/^https:\/\//);
    }
  });

  it("has every logo file it points at", () => {
    for (const backer of BACKERS.filter((entry) => entry.logo)) {
      expect(backer.logo, backer.name).toMatch(/^\//);
      expect(
        fs.existsSync(path.join(ROOT, "public", backer.logo ?? "")),
        `${backer.name}: ${backer.logo} is not in public/`,
      ).toBe(true);
    }
  });

  /*
   * The README is one of the promised placements, and the one the site cannot
   * render from this config, so it is the one that gets forgotten.
   */
  it("names every backer in the README", () => {
    expect(BACKER_PLACEMENTS.some((p) => p.title === "README")).toBe(true);
    const readme = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");
    for (const backer of BACKERS) {
      expect(readme, backer.name).toContain(
        `${backer.role} [${backer.name}](${backer.href})`,
      );
    }
  });

  /*
   * Netlify's open source plan is conditional on this exact wording on the
   * main page, and downgrades the plan if it goes missing.
   */
  it("keeps the wording Netlify's open source plan requires", () => {
    const netlify = BACKERS.find((backer) => backer.name === "Netlify");
    expect(netlify && `${netlify.role} ${netlify.name}`).toBe(
      "This site is powered by Netlify",
    );
  });

  it("gives companies a contact address", () => {
    expect(SPONSOR_EMAIL).toMatch(/^[^@\s]+@[^@\s]+\.[^@\s]+$/);
  });
});
