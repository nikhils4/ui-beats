import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import AudioVisualizerUsage from "@/components/usage/component/audio-visualizer.usage";
import AudioVisualizerPlayground from "@/components/playground/component/audio-visualizer.playground";

/**
 * The docs demo's microphone toggle.
 *
 * The usage file is what readers and agents copy, so a leaked microphone here
 * becomes a leaked microphone in their apps.
 */

function fakeStream() {
  const track = {
    stop: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };
  return {
    track,
    stream: {
      getTracks: () => [track],
      getAudioTracks: () => [track],
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    } as unknown as MediaStream,
  };
}

/** A getUserMedia whose answer the test controls, like a permission prompt. */
function deferredMic() {
  const resolvers: ((s: MediaStream) => void)[] = [];
  const getUserMedia = vi.fn(
    () => new Promise<MediaStream>((resolve) => resolvers.push(resolve)),
  );
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: { getUserMedia },
  });
  return {
    getUserMedia,
    answer: (i: number, s: MediaStream) => resolvers[i]?.(s),
  };
}

afterEach(() => {
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: undefined,
  });
});

describe("audio visualizer mic toggle", () => {
  it("stops the mic when the prompt is answered after the demo unmounts", async () => {
    const mic = deferredMic();
    const { unmount } = render(<AudioVisualizerUsage />);
    fireEvent.click(
      screen.getByRole("button", { name: "Try it with your mic" }),
    );
    unmount();

    const { stream, track } = fakeStream();
    await act(async () => mic.answer(0, stream));

    expect(track.stop).toHaveBeenCalled();
  });

  it("asks only once while the prompt is open", () => {
    const mic = deferredMic();
    render(<AudioVisualizerUsage />);
    fireEvent.click(
      screen.getByRole("button", { name: "Try it with your mic" }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Waiting for your mic…" }),
    );

    expect(mic.getUserMedia).toHaveBeenCalledTimes(1);
  });

  it("releases the mic when switched off and when unmounted", async () => {
    const mic = deferredMic();
    const { unmount } = render(<AudioVisualizerUsage />);

    fireEvent.click(
      screen.getByRole("button", { name: "Try it with your mic" }),
    );
    const first = fakeStream();
    await act(async () => mic.answer(0, first.stream));
    fireEvent.click(screen.getByRole("button", { name: "Stop microphone" }));
    expect(first.track.stop).toHaveBeenCalled();

    fireEvent.click(
      screen.getByRole("button", { name: "Try it with your mic" }),
    );
    const second = fakeStream();
    await act(async () => mic.answer(1, second.stream));
    unmount();
    expect(second.track.stop).toHaveBeenCalled();
  });

  it("says so when the mic can't be used", async () => {
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: undefined,
    });
    render(<AudioVisualizerUsage />);
    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: "Try it with your mic" }),
      );
    });
    expect(screen.getByRole("status")).toHaveTextContent(
      "Couldn't use your microphone.",
    );
  });
});

/** Lets the harness's deferred release run. */
const nextTick = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

describe("studio harness mic", () => {
  /*
   * The studio keys the harness by its generated snippet, so every control
   * change unmounts it and mounts a fresh one.
   */
  it("keeps the mic through a remount, as when a control changes", async () => {
    const mic = deferredMic();
    const first = render(<AudioVisualizerPlayground values={{}} />);
    fireEvent.click(
      screen.getByRole("button", { name: "Try it with your mic" }),
    );
    const { stream, track } = fakeStream();
    await act(async () => mic.answer(0, stream));

    first.unmount();
    render(<AudioVisualizerPlayground values={{ barCount: 64 }} />);
    await nextTick();

    expect(track.stop).not.toHaveBeenCalled();
    expect(
      screen.getByRole("button", { name: "Stop microphone" }),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Stop microphone" }));
    expect(track.stop).toHaveBeenCalled();
  });

  it("releases the mic once the studio closes", async () => {
    const mic = deferredMic();
    const view = render(<AudioVisualizerPlayground values={{}} />);
    fireEvent.click(
      screen.getByRole("button", { name: "Try it with your mic" }),
    );
    const { stream, track } = fakeStream();
    await act(async () => mic.answer(0, stream));

    view.unmount();
    await nextTick();
    expect(track.stop).toHaveBeenCalled();
  });

  it("stops a mic granted after the studio closed", async () => {
    const mic = deferredMic();
    const view = render(<AudioVisualizerPlayground values={{}} />);
    fireEvent.click(
      screen.getByRole("button", { name: "Try it with your mic" }),
    );
    view.unmount();
    await nextTick();

    const { stream, track } = fakeStream();
    await act(async () => mic.answer(0, stream));
    expect(track.stop).toHaveBeenCalled();
  });
});
