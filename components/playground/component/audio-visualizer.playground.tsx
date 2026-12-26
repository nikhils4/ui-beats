"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useReducedMotion } from "motion/react";
import { AudioVisualizer } from "@/components/demo/component/audio-visualizer";
import { asProps } from "@/lib/playground";
import type { PlaygroundHarnessProps } from "@/types/playground.type";

/*
 * The microphone lives here, outside the harness, because the studio remounts
 * the harness on every control change so entrance animations replay. State
 * held inside it would be thrown away, and the mic with it, each time a slider
 * moved.
 *
 * The stream is released only once no harness is mounted: a remount unmounts
 * the old harness and mounts the new one in the same commit, so the release
 * waits a tick and checks again before stopping anything.
 */
interface MicState {
  stream: MediaStream | null;
  pending: boolean;
  failed: boolean;
}

let mic: MicState = { stream: null, pending: false, failed: false };
let request = 0;
let mounted = 0;
const listeners = new Set<() => void>();

function setMic(next: Partial<MicState>) {
  mic = { ...mic, ...next };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const SERVER_MIC: MicState = { stream: null, pending: false, failed: false };

function release() {
  request += 1;
  mic.stream?.getTracks().forEach((track) => track.stop());
  setMic({ stream: null, pending: false });
}

/** Reset the button if the device goes away on its own. */
function watch(stream: MediaStream) {
  const ended = () => {
    if (mic.stream === stream) release();
  };
  stream.getTracks().forEach((track) => track.addEventListener("ended", ended));
}

async function toggleMic() {
  if (mic.stream) {
    release();
    return;
  }
  if (mic.pending) return;
  const id = ++request;
  setMic({ pending: true, failed: false });
  try {
    const next = await navigator.mediaDevices.getUserMedia({ audio: true });
    // Switched off, superseded, or the studio closed while the prompt was open.
    if (id !== request || mounted === 0) {
      next.getTracks().forEach((track) => track.stop());
      return;
    }
    watch(next);
    setMic({ stream: next, pending: false });
  } catch {
    if (id === request) setMic({ pending: false, failed: true });
  }
}

/**
 * Playground harness for AudioVisualizer.
 *
 * Mirrors `components/usage/component/audio-visualizer.usage.tsx` so the
 * studio and the docs page show the same demo: the synthetic signal until the
 * button swaps in the microphone. `source` has no control of its own.
 */
export default function AudioVisualizerPlayground({
  values,
}: PlaygroundHarnessProps) {
  const props = asProps(AudioVisualizer, values);
  const { stream, pending, failed } = useSyncExternalStore(
    subscribe,
    () => mic,
    () => SERVER_MIC,
  );
  // With reduced motion the visualizer draws one still frame, so a live mic
  // would only ever show a flat row. The button is not offered then.
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    mounted += 1;
    return () => {
      mounted -= 1;
      setTimeout(() => {
        if (mounted === 0) release();
      }, 0);
    };
  }, []);

  return (
    <div className="flex w-full max-w-lg flex-col items-center gap-3 px-6">
      <AudioVisualizer {...props} source={stream} className="h-48" />
      {prefersReducedMotion ? null : (
        <>
          <button
            type="button"
            onClick={toggleMic}
            disabled={pending}
            className="rounded-full border bg-card px-4 py-1.5 text-sm font-medium transition-colors hover:bg-accent disabled:opacity-60"
          >
            {stream
              ? "Stop microphone"
              : pending
                ? "Waiting for your mic…"
                : "Try it with your mic"}
          </button>
          <p role="status" className="text-xs text-muted-foreground">
            {failed ? "Couldn't use your microphone." : null}
          </p>
        </>
      )}
    </div>
  );
}
