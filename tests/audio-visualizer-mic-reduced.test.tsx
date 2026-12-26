import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import AudioVisualizerUsage from "@/components/usage/component/audio-visualizer.usage";
import AudioVisualizerPlayground from "@/components/playground/component/audio-visualizer.playground";

/*
 * Under reduced motion the visualizer draws a single still frame, so a live
 * microphone would only ever show a flat row while the browser reports the mic
 * as in use. Neither demo offers it then.
 */
vi.mock("motion/react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("motion/react")>()),
  useReducedMotion: () => true,
}));

describe("mic button under reduced motion", () => {
  it("is not offered on the docs demo", () => {
    render(<AudioVisualizerUsage />);
    expect(screen.queryByRole("button", { name: /mic/i })).toBeNull();
  });

  it("is not offered in the studio", () => {
    render(<AudioVisualizerPlayground values={{}} />);
    expect(screen.queryByRole("button", { name: /mic/i })).toBeNull();
  });
});
