"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/website/copy-button";
import { AudioVisualizer } from "@/components/demo/component/audio-visualizer";
import { Marquee } from "@/components/demo/component/marquee";
import { siteConfig } from "@/lib/site";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.07, delayChildren: 0.05 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: [0.21, 0.47, 0.32, 0.98] as const },
  },
};

/** The frequency ruler under the stage, like the scale on an analyser. */
const SCALE = ["40", "100", "250", "1k", "4k", "16k"];

export interface HeroComponentLink {
  title: string;
  href: string;
}

interface HeroSectionProps {
  componentCount: number;
  latestComponent?: string;
  latestHref?: string;
  /** Every component, for the tracklist along the bottom of the hero. */
  components: HeroComponentLink[];
}

/**
 * The opening of the site, set like a mixing desk.
 *
 * The library's own Audio Visualizer is the hero image: a live component
 * rather than a screenshot of one, and the clearest way to say what "UI
 * Beats" means before anyone reads a word. With no source it plays its
 * synthetic beat, and under reduced motion it holds one still frame.
 *
 * The headline keeps the words people search for ("animated React
 * components") and lights one word in the signal ramp.
 */
export function HeroSection({
  componentCount,
  latestComponent,
  latestHref,
  components,
}: HeroSectionProps) {
  const installCommand = `npx shadcn@latest add ${siteConfig.url}/r/audio-visualizer.json`;

  return (
    <section className="relative overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_70%_55%_at_50%_0%,black,transparent)] opacity-[0.22]" />
        <div className="absolute bottom-[-18rem] left-1/2 h-[30rem] w-[60rem] -translate-x-1/2 rounded-[100%] bg-brand/20 blur-[140px]" />
        <div className="absolute right-[8%] bottom-[-10rem] h-[18rem] w-[26rem] rounded-full bg-accent-pink/15 blur-[120px]" />
      </div>

      <motion.div
        className="relative mx-auto max-w-(--breakpoint-xl) px-4 pt-14 pb-10 md:px-8 md:pt-20"
        initial="hidden"
        animate="visible"
        variants={containerVariants}
      >
        {/* Status strip: what is on, how much there is, what just landed. */}
        <motion.div
          variants={itemVariants}
          className="flex flex-wrap items-center gap-x-5 gap-y-2 eyebrow"
        >
          <span className="inline-flex items-center gap-2 text-foreground">
            <span className="size-1.5 animate-led rounded-full bg-signal shadow-[0_0_10px_var(--signal)] motion-reduce:animate-none" />
            On air
          </span>
          <span className="tabular-nums">{componentCount} components</span>
          <span>MIT licensed</span>
          {latestComponent && latestHref ? (
            <Link
              href={latestHref}
              className="group inline-flex items-center gap-1.5 text-foreground/80 transition-colors hover:text-foreground"
            >
              <span className="text-signal">New</span>
              {latestComponent}
              <ArrowUpRight className="size-3 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          ) : null}
        </motion.div>

        {/* `leading-[0.92]` with `pb` for the lit word: background-clipped text
            only paints inside the padding box, and a tighter line would cut
            the descender off "pulse"'s p. */}
        <motion.h1
          variants={itemVariants}
          className="mt-8 max-w-5xl font-wide text-[clamp(2.6rem,6.8vw,6rem)] leading-[0.98] font-bold tracking-[-0.032em] text-balance"
        >
          Animated React components with a{" "}
          <span className="text-signal-gradient pb-[0.08em]">pulse.</span>
        </motion.h1>

        <motion.div
          variants={itemVariants}
          className="mt-7 flex flex-col gap-7"
        >
          <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-xl">
            {componentCount} components you install as source, not as a package.
            Copy, paste, ship, then change anything.
          </p>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button
              size="lg"
              asChild
              className="gap-2 rounded-full px-6 shadow-brand"
            >
              <Link href="/docs/getting-started/introduction">
                Browse components
                <ArrowRight className="size-4" />
              </Link>
            </Button>
            {/* Wide enough for the whole command on a laptop. At 24rem it was
                cut to "https://uibeats.co…", so the one thing worth copying
                could not be read before copying it. */}
            <div className="relative min-w-0 sm:max-w-[36rem] sm:flex-1">
              <div className="flex items-center gap-3 overflow-hidden rounded-full border border-border bg-card/60 py-3 pr-12 pl-5 backdrop-blur">
                <span aria-hidden="true" className="text-signal select-none">
                  $
                </span>
                <code className="min-w-0 flex-1 truncate font-mono text-xs text-muted-foreground">
                  {installCommand}
                </code>
              </div>
              <CopyButton
                value={installCommand}
                label="Copy install command"
                className="top-1/2 right-2 z-20 -translate-y-1/2"
              />
            </div>
          </div>
        </motion.div>

        {/* The stage. The visualizer is the real component at full width,
            framed like an analyser with its channel labels and a ruler. */}
        <motion.div
          variants={itemVariants}
          className="relative mt-12 overflow-hidden rounded-3xl border border-border bg-card/40 backdrop-blur-sm"
        >
          <div className="flex items-center justify-between border-b border-border/70 px-5 py-3 eyebrow">
            <span className="flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-accent-pink" />
              Audio Visualizer
            </span>
            <span className="hidden sm:inline">Input · Synth 120 BPM</span>
            <Link
              href="/docs/component/audio-visualizer"
              className="text-foreground/70 transition-colors hover:text-foreground"
            >
              Open<span className="sr-only"> Audio Visualizer</span>
            </Link>
          </div>
          <div className="px-3 pt-8 sm:px-8">
            <AudioVisualizer
              barCount={72}
              gap={3}
              className="h-40 sm:h-56"
              aria-label="Audio visualizer playing a synthetic beat"
            />
          </div>
          <div
            aria-hidden="true"
            className="flex justify-between border-t border-border/70 px-5 py-2.5 eyebrow text-[10px]"
          >
            {SCALE.map((mark) => (
              <span key={mark}>{mark}</span>
            ))}
          </div>
        </motion.div>
      </motion.div>

      {/* Every component as a numbered tracklist, ticking past. It shows the
          breadth of the library in one glance and links each page. */}
      <div className="relative border-y border-border/60 bg-card/20 py-3">
        <Marquee speed={32} pauseOnHover fadeEdges>
          {components.map(({ title, href }, index) => (
            <Link
              key={href}
              href={href}
              className="mx-4 inline-flex items-baseline gap-2 text-xs whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground"
            >
              <span
                aria-hidden="true"
                className="font-mono text-[10px] text-foreground/60 tabular-nums"
              >
                {String(index + 1).padStart(2, "0")}
              </span>
              {title}
            </Link>
          ))}
        </Marquee>
      </div>
    </section>
  );
}
