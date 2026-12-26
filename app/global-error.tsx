"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

/**
 * Last-resort boundary for errors in the root layout itself.
 *
 * `app/error.tsx` handles everything below the layout. When the layout throws
 * there is no layout left to render into, so this replaces the whole document
 * and keeps to plain markup: no theme, fonts or site chrome, any of which may
 * be what failed.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          fontFamily: "system-ui, sans-serif",
          display: "grid",
          placeItems: "center",
          minHeight: "100svh",
          margin: 0,
        }}
      >
        <div style={{ textAlign: "center", padding: "0 1rem" }}>
          <h1>Something went wrong</h1>
          <p>The page failed to load.</p>
          <button type="button" onClick={reset}>
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
