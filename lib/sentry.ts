/**
 * Shared Sentry options for the browser, server and edge runtimes.
 *
 * Errors only, plus a thin sample of traces. Session Replay is left out on
 * purpose: it is the heaviest part of the SDK and records what visitors do,
 * which a component library has no reason to keep.
 *
 * No events are sent unless `NEXT_PUBLIC_SENTRY_DSN` is set, so local runs,
 * forks and CI report nothing. The build plugin's own usage telemetry is
 * switched off in `next.config.mjs`.
 */
export const sentryDsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

/** The only request headers worth keeping: what browser, what language. */
const ALLOWED_HEADERS = new Set(["user-agent", "accept-language"]);

function withoutQuery(url: string): string {
  const cut = url.search(/[?#]/);
  return cut === -1 ? url : url.slice(0, cut);
}

/** The parts of an event that can carry a visitor's identity or location. */
interface ScrubbableEvent {
  request?: {
    headers?: Record<string, string>;
    cookies?: unknown;
    query_string?: unknown;
    url?: string;
  };
  contexts?: object;
  user?: unknown;
}

/**
 * Strip a visitor's identity and location from an event before it is sent.
 *
 * `dataCollection` is meant to do this and does not, for server errors: with
 * `userInfo`, `cookies`, `httpHeaders` and `urlQueryParams` all restricted,
 * `captureRequestError` in 11.29 still sent Netlify's
 * `x-nf-client-connection-ip`, `client-ip`, `x-nf-geo` (city and
 * coordinates), cookies and full query strings. So the event is scrubbed here
 * regardless of what the SDK decided to collect.
 */
export function scrubEvent<T extends ScrubbableEvent>(event: T): T {
  const request = event.request;
  if (request) {
    if (request.headers) {
      request.headers = Object.fromEntries(
        Object.entries(request.headers).filter(([name]) =>
          ALLOWED_HEADERS.has(name.toLowerCase()),
        ),
      );
    }
    delete request.cookies;
    delete request.query_string;
    if (typeof request.url === "string")
      request.url = withoutQuery(request.url);
  }

  const nextjs = (event.contexts as Record<string, unknown> | undefined)
    ?.nextjs as { request_path?: unknown } | undefined;
  if (nextjs && typeof nextjs.request_path === "string") {
    nextjs.request_path = withoutQuery(nextjs.request_path);
  }

  delete event.user;
  return event;
}

export const sentryOptions = {
  dsn: sentryDsn,
  environment: process.env.NODE_ENV,
  // Every trace locally, one in ten in production.
  tracesSampleRate: process.env.NODE_ENV === "development" ? 1.0 : 0.1,
  // Ask the SDK to collect as little as it can; `scrubEvent` enforces it.
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: {
      request: { allow: ["user-agent", "accept-language"] },
      response: false,
    },
    urlQueryParams: false,
  },
  beforeSend: scrubEvent,
  beforeSendTransaction: scrubEvent,
};
