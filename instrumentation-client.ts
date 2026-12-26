import * as Sentry from "@sentry/nextjs";
import { sentryDsn, sentryOptions } from "@/lib/sentry";

// Browser error reporting. Off when no DSN is set.
if (sentryDsn) {
  Sentry.init({
    ...sentryOptions,
    // Noise from visitors' browser extensions, not from this site.
    ignoreErrors: [
      "Could not establish connection. Receiving end does not exist.",
      "The message port closed before a response was received.",
      "Extension context invalidated.",
    ],
    denyUrls: [
      /^chrome-extension:\/\//,
      /^moz-extension:\/\//,
      /^safari-(web-)?extension:\/\//,
    ],
  });
}

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
