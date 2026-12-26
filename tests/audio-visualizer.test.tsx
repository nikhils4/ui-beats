import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render } from "@testing-library/react";
import { AudioVisualizer } from "@/components/demo/component/audio-visualizer";

/*
 * jsdom has no Web Audio, so these stand in for just enough of it to see which
 * route the component wires a source through. The route is the whole point:
 * an element playing a live stream hands `createMediaElementSource` silence,
 * so it has to be read through its stream instead.
 */
class FakeStream extends EventTarget {
  tracks: { id: string }[];
  constructor(tracks: { id: string }[]) {
    super();
    this.tracks = tracks;
  }
  getAudioTracks() {
    return this.tracks;
  }
}

const calls = { stream: 0, element: 0, closed: 0 };

class FakeAudioContext {
  state = "running";
  sampleRate = 48_000;
  destination = {};
  resume = () => Promise.resolve();
  close() {
    calls.closed += 1;
    return Promise.resolve();
  }
  createAnalyser() {
    return { frequencyBinCount: 1024, getByteFrequencyData() {} };
  }
  createMediaStreamSource() {
    calls.stream += 1;
    return { connect() {}, disconnect() {} };
  }
  createMediaElementSource() {
    calls.element += 1;
    return { connect() {}, disconnect() {} };
  }
}

function audioWithStream(stream: FakeStream) {
  const element = document.createElement("audio");
  Object.defineProperty(element, "srcObject", {
    value: stream,
    configurable: true,
    writable: true,
  });
  return element;
}

describe("AudioVisualizer sources", () => {
  beforeEach(() => {
    calls.stream = 0;
    calls.element = 0;
    calls.closed = 0;
    vi.stubGlobal("MediaStream", FakeStream);
    vi.stubGlobal("AudioContext", FakeAudioContext);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("reads an element's live stream rather than capturing the element", () => {
    const element = audioWithStream(new FakeStream([{ id: "a" }]));
    const { unmount } = render(<AudioVisualizer source={element} />);

    expect(calls.stream).toBe(1);
    expect(calls.element).toBe(0);

    // The stream gets a context of its own, which must not outlive it.
    unmount();
    expect(calls.closed).toBe(1);
  });

  it("waits for a stream's audio track before wiring it", () => {
    const stream = new FakeStream([]);
    render(<AudioVisualizer source={audioWithStream(stream)} />);
    expect(calls.stream).toBe(0);

    stream.tracks.push({ id: "a" });
    act(() => {
      stream.dispatchEvent(
        Object.assign(new Event("addtrack"), { track: { kind: "audio" } }),
      );
    });
    expect(calls.stream).toBe(1);
  });

  it("re-wires an element when it starts playing a different stream", () => {
    const element = audioWithStream(new FakeStream([{ id: "a" }]));
    render(<AudioVisualizer source={element} />);
    expect(calls.stream).toBe(1);

    element.srcObject = new FakeStream([{ id: "a" }]) as unknown as MediaStream;
    act(() => {
      element.dispatchEvent(new Event("loadstart"));
    });
    expect(calls.stream).toBe(2);
    expect(calls.closed).toBe(1);
  });

  it("captures a file from this site", () => {
    const element = document.createElement("audio");
    element.src = "/sounds/beat.mp3";
    render(<AudioVisualizer source={element} />);

    expect(calls.element).toBe(1);
  });

  it("captures an element mounted empty once its first file loads", () => {
    const element = document.createElement("audio");
    render(<AudioVisualizer source={element} />);
    expect(calls.element).toBe(0);

    element.src = "/sounds/beat.mp3";
    act(() => {
      element.dispatchEvent(new Event("loadstart"));
    });
    expect(calls.element).toBe(1);
  });

  it("notices an audio track added by page code, which fires no event", () => {
    vi.useFakeTimers();
    try {
      const stream = new FakeStream([]);
      render(<AudioVisualizer source={stream as unknown as MediaStream} />);
      expect(calls.stream).toBe(0);

      stream.tracks.push({ id: "a" });
      act(() => {
        vi.advanceTimersByTime(600);
      });
      expect(calls.stream).toBe(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("re-wires when page code swaps the audio track", () => {
    vi.useFakeTimers();
    try {
      const stream = new FakeStream([{ id: "old" }]);
      render(<AudioVisualizer source={stream as unknown as MediaStream} />);
      expect(calls.stream).toBe(1);

      stream.tracks.splice(0, 1, { id: "new" });
      act(() => {
        vi.advanceTimersByTime(600);
      });
      expect(calls.stream).toBe(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it("goes back to the synthetic signal when an element's stream is cleared", () => {
    const element = audioWithStream(new FakeStream([{ id: "a" }]));
    element.crossOrigin = "anonymous";
    render(<AudioVisualizer source={element} />);
    expect(calls.stream).toBe(1);

    element.srcObject = null;
    act(() => {
      element.dispatchEvent(new Event("emptied"));
    });
    expect(calls.closed).toBe(1);
    // An empty element is never captured, even one with crossOrigin set.
    expect(calls.element).toBe(0);
  });

  it("ignores a video track coming or going", () => {
    const stream = new FakeStream([{ id: "a" }]);
    render(<AudioVisualizer source={stream as unknown as MediaStream} />);
    expect(calls.stream).toBe(1);

    act(() => {
      stream.dispatchEvent(
        Object.assign(new Event("addtrack"), { track: { kind: "video" } }),
      );
    });
    expect(calls.stream).toBe(1);
  });

  it("captures a file from another site that allows it through CORS", () => {
    const element = document.createElement("audio");
    element.crossOrigin = "anonymous";
    element.src = "https://cdn.example.com/episode.mp3";
    render(<AudioVisualizer source={element} />);

    expect(calls.element).toBe(1);
  });

  it("leaves a file from another site without CORS alone", () => {
    const element = document.createElement("audio");
    element.src = "https://cdn.example.com/episode.mp3";
    render(<AudioVisualizer source={element} />);

    expect(calls.element).toBe(0);
  });
});
