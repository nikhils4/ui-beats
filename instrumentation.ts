import * as Sentry from "@sentry/nextjs";
import { sentryDsn, sentryOptions } from "@/lib/sentry";

/**
 * Server and edge error reporting.
 *
 * Both runtimes take the same options, so there is no separate
 * `sentry.server.config` / `sentry.edge.config` pair to keep in step.
 */
export async function register() {
  if (!sentryDsn) return;
  if (
    process.env.NEXT_RUNTIME === "nodejs" ||
    process.env.NEXT_RUNTIME === "edge"
  ) {
    Sentry.init(sentryOptions);
  }
}

// Errors thrown in server components, route handlers and the proxy.
export const onRequestError = Sentry.captureRequestError;
