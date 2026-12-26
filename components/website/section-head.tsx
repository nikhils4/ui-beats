import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface SectionHeadProps {
  /** Track number, e.g. "02". Sections read as a running order. */
  track: string;
  /** The mono label beside the number, e.g. "The library". */
  label: string;
  title: ReactNode;
  description?: ReactNode;
  /** Right-hand link, aligned to the baseline of the title on wide screens. */
  action?: ReactNode;
  className?: string;
}

/**
 * The heading every home-page section opens with.
 *
 * Set like a tracklist: a number, a hairline and a mono label, then the title
 * in the wide cut of Archivo. One component so the running order stays
 * consistent; four hand-built headers had already drifted apart in size,
 * colour and spacing.
 */
export function SectionHead({
  track,
  label,
  title,
  description,
  action,
  className,
}: SectionHeadProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-6 md:flex-row md:items-end md:justify-between",
        className,
      )}
    >
      <div className="max-w-2xl">
        <p className="flex items-center gap-3 eyebrow">
          <span className="text-foreground tabular-nums">{track}</span>
          <span aria-hidden="true" className="h-px w-8 bg-border" />
          {label}
        </p>
        <h2 className="mt-5 font-wide text-2xl leading-[0.98] font-extrabold tracking-[-0.03em] text-balance uppercase sm:text-4xl">
          {title}
        </h2>
        {description ? (
          <p className="mt-5 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
            {description}
          </p>
        ) : null}
      </div>
      {action}
    </div>
  );
}

/** The quiet "see all" link that sits opposite a section title. */
export function SectionAction({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-2 eyebrow text-foreground/70 transition-colors group-hover:text-foreground">
      {children}
    </span>
  );
}
