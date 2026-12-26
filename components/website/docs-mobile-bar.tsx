"use client";

import Link from "next/link";
import { Menu } from "lucide-react";
import { BrandLockup } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { useSidebar } from "@/components/ui/sidebar";
import { CommandMenu } from "@/components/website/command-menu";
import { ModeToggle } from "@/components/website/ui-theme-toggle";

/**
 * The docs top bar on phones.
 *
 * Docs pages drop the site header for their sidebar, and below `md` the
 * sidebar is a closed sheet. That left a phone with no logo, no search and no
 * way home: only a 28px panel icon tucked beside the breadcrumb. This bar
 * gives the same three things the header gives everywhere else, plus a menu
 * button that is big enough to hit.
 */
export function DocsMobileBar() {
  const { toggleSidebar } = useSidebar();

  return (
    <div className="sticky top-0 z-40 flex h-14 w-full items-center gap-2 border-b border-border/60 bg-background/80 px-3 backdrop-blur-xl md:hidden">
      <Button
        variant="ghost"
        size="icon"
        className="size-9"
        onClick={toggleSidebar}
        aria-label="Open the docs menu"
      >
        <Menu className="size-5" />
      </Button>
      <Link href="/" className="flex items-center">
        <BrandLockup />
        <span className="sr-only">UI Beats home</span>
      </Link>
      <div className="ml-auto flex items-center gap-1">
        <CommandMenu small />
        <ModeToggle className="size-9" />
      </div>
    </div>
  );
}
