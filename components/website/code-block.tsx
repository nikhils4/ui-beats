import { highlight } from "@/lib/highlight";
import { CopyButton } from "@/components/website/copy-button";
import { cn } from "@/lib/utils";

interface CodeBlockProps {
  code: string;
  language?: string;
  /** Optional filename shown in a header strip above the code. */
  title?: string;
  className?: string;
  maxHeight?: string;
}

/**
 * Server component: highlights at build time and ships static HTML.
 *
 * Only the copy button is a client island, so a docs page with six snippets
 * costs one small bundle rather than a full syntax highlighter.
 */
export async function CodeBlock({
  code,
  language = "tsx",
  title,
  className,
  maxHeight = "32rem",
}: CodeBlockProps) {
  const html = await highlight(code, language);
  const isShell = language === "bash" || language === "sh";

  return (
    <figure
      className={cn(
        // `max-w-full` + the scroll container below keep long lines inside the
        // column instead of widening the whole docs layout.
        "group relative my-4 w-full max-w-full overflow-hidden rounded-xl border bg-card shadow-subtle",
        className,
      )}
    >
      {title ? (
        <figcaption className="flex items-center gap-2 border-b bg-muted/50 px-4 py-2.5">
          {/* Three dots read as "this is a file", cheaper than an icon set. */}
          <span aria-hidden="true" className="flex gap-1.5">
            <span className="size-2.5 rounded-full bg-destructive/40" />
            <span className="size-2.5 rounded-full bg-warning/40" />
            <span className="size-2.5 rounded-full bg-success/40" />
          </span>
          <span className="ml-1 font-mono text-xs text-muted-foreground">
            {title}
          </span>
        </figcaption>
      ) : null}

      {/*
        The button floats over the code, and a line longer than the column (an
        install URL on a phone, say) used to run underneath it unreadably. A
        solid backdrop keeps the glyphs behind it from colliding; the button's
        default `opacity-70` is overridden because it made that backdrop see-
        through too, and the right padding on the code lets the end of a long
        line scroll clear of it.
      */}
      {/* A short fade under the button, so a line that runs beneath it on a
          narrow screen fades out rather than reappearing on its far side. */}
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute right-0 z-[5] w-16 bg-gradient-to-l from-card from-55% to-transparent",
          title ? "top-10 bottom-0" : "inset-y-0",
        )}
      />
      <CopyButton
        value={code}
        className={cn(
          "border border-border/70 bg-card text-muted-foreground opacity-100 shadow-subtle hover:bg-accent hover:text-foreground",
          isShell && !title ? "top-1/2 -translate-y-1/2" : null,
          title && "top-12",
        )}
      />

      <div
        className={cn(
          "overflow-auto text-sm [&_pre]:!bg-transparent [&_pre]:p-4 [&_pre]:pr-14",
          isShell && "[&_pre]:py-3.5",
        )}
        style={{ maxHeight }}
        // Shiki output is generated at build time from source in this repo,
        // never from user input.
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </figure>
  );
}
