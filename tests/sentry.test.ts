import { describe, expect, it } from "vitest";
import { scrubEvent, sentryOptions } from "@/lib/sentry";

/**
 * What a server error report carries off a Netlify request.
 *
 * Netlify adds its own IP and geolocation headers, which the SDK's
 * `dataCollection` settings did not remove in 11.29. These are the values
 * that must never reach Sentry.
 */
function netlifyEvent() {
  return {
    request: {
      url: "https://uibeats.com/docs/card/flip-card?utm_source=x#top",
      query_string: "utm_source=x",
      cookies: { session: "abc" },
      headers: {
        "x-nf-client-connection-ip": "203.0.113.9",
        "client-ip": "203.0.113.9",
        "x-forwarded-for": "203.0.113.9",
        "x-nf-geo": "eyJjaXR5IjoiVG9yb250byJ9",
        "x-country": "CA",
        cookie: "session=abc",
        referer: "https://uibeats.com/?q=secret",
        "User-Agent": "Mozilla/5.0 test",
        "accept-language": "en",
      },
    },
    contexts: {
      nextjs: { request_path: "/docs/card/flip-card?utm_source=x" },
    },
    user: { ip_address: "203.0.113.9" },
  };
}

describe("sentry event scrubbing", () => {
  it("keeps only the browser and language headers", () => {
    expect(scrubEvent(netlifyEvent()).request.headers).toEqual({
      "User-Agent": "Mozilla/5.0 test",
      "accept-language": "en",
    });
  });

  it("drops cookies, query strings and the user", () => {
    const event = scrubEvent(netlifyEvent());
    expect(event.request.url).toBe("https://uibeats.com/docs/card/flip-card");
    expect(event.request).not.toHaveProperty("cookies");
    expect(event.request).not.toHaveProperty("query_string");
    expect(event.contexts.nextjs.request_path).toBe("/docs/card/flip-card");
    expect(event).not.toHaveProperty("user");
  });

  it("leaves nothing that identifies or locates the visitor", () => {
    const sent = JSON.stringify(scrubEvent(netlifyEvent()));
    for (const value of ["203.0.113.9", "eyJjaXR5", "CA", "secret", "abc"]) {
      expect(sent, value).not.toContain(value);
    }
  });

  it("runs on errors and on traces", () => {
    expect(sentryOptions.beforeSend).toBe(scrubEvent);
    expect(sentryOptions.beforeSendTransaction).toBe(scrubEvent);
  });
});
