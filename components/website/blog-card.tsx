import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Post } from "@/lib/blog";

interface BlogCardProps {
  post: Post;
  featured?: boolean;
}

/** How many category chips a card shows before the rest fold into "+N". */
const MAX_TAGS = 2;

/**
 * One post in the blog index.
 *
 * The whole card is the link. It used to be a card with a full-width "Read
 * more" button at the bottom, six of them in a grid, which made the page read
 * as a wall of buttons; and with every category listed the chips wrapped to a
 * second line on some cards and not others, so the titles started at
 * different heights across a row. Two chips and a count keep every card on
 * the same rhythm.
 */
export default function BlogCard({ post, featured = false }: BlogCardProps) {
  const shown = post.categories.slice(0, MAX_TAGS);
  const hidden = post.categories.length - shown.length;

  return (
    <Link
      href={`/blogs/${post.slug}`}
      // Named by the title alone. Without this the link's name would be every
      // word on the card, tags and summary included, read out in one breath.
      aria-label={post.title}
      className={cn(
        "group flex h-full flex-col rounded-2xl border bg-card/60 p-6 transition-colors hover:border-brand/40 hover:bg-card",
        featured && "md:col-span-2 lg:col-span-3",
      )}
    >
      <div className="flex items-center gap-1.5 overflow-hidden">
        {shown.map((category) => (
          <span
            key={category}
            className="shrink-0 rounded-full border bg-muted/50 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground"
          >
            {category}
          </span>
        ))}
        {hidden > 0 ? (
          <span className="shrink-0 text-[11px] text-muted-foreground">
            +{hidden}
          </span>
        ) : null}
      </div>

      <h2
        className={cn(
          "mt-4 font-display leading-snug font-bold tracking-[-0.02em] text-balance",
          featured ? "text-2xl" : "text-xl",
        )}
      >
        {post.title}
      </h2>

      <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
        {post.description}
      </p>

      <div className="mt-auto flex items-center justify-between gap-4 pt-6 text-xs text-muted-foreground">
        <span className="flex items-center gap-2">
          {/* Fixed locale: `toLocaleDateString()` with no locale renders with
              the server's locale on the server and the visitor's in the
              browser, which is a hydration mismatch. */}
          <time dateTime={post.date}>
            {new Date(post.date).toLocaleDateString("en-US", {
              year: "numeric",
              month: "short",
              day: "numeric",
              timeZone: "UTC",
            })}
          </time>
          <span aria-hidden="true">·</span>
          {post.readTime}
        </span>
        <span className="inline-flex items-center gap-1 font-medium text-foreground/80 transition-colors group-hover:text-brand">
          Read
          <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </span>
      </div>
    </Link>
  );
}
