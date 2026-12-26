"use client";

import { useEffect, useRef, useState } from "react";
import { AudioVisualizer } from "@/components/demo/component/audio-visualizer";
import { asProps } from "@/lib/playground";
import type { PlaygroundHarnessProps } from "@/types/playground.type";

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
  // No stream means the synthetic signal; the button swaps in a microphone.
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  // Bumped on unmount, so a permission prompt answered after the demo has
  // gone releases its microphone instead of leaving it running.
  const request = useRef(0);

  useEffect(
    () => () => {
      request.current += 1;
    },
    [],
  );

  // Release the microphone when it is switched off, replaced or unmounted,
  // and reset the button if the device goes away on its own.
  useEffect(() => {
    if (!stream) return;
    const tracks = stream.getTracks();
    const ended = () => setStream(null);
    tracks.forEach((track) => track.addEventListener("ended", ended));
    return () => {
      tracks.forEach((track) => {
        track.removeEventListener("ended", ended);
        track.stop();
      });
    };
  }, [stream]);

  const toggle = async () => {
    if (stream) {
      setStream(null);
      return;
    }
    const id = ++request.current;
    setPending(true);
    setFailed(false);
    try {
      const next = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (id !== request.current) {
        next.getTracks().forEach((track) => track.stop());
        return;
      }
      setStream(next);
    } catch {
      if (id === request.current) setFailed(true);
    } finally {
      if (id === request.current) setPending(false);
    }
  };

  return (
    <div className="flex w-full max-w-lg flex-col items-center gap-3 px-6">
      <AudioVisualizer {...props} source={stream} className="h-48" />
      <button
        type="button"
        onClick={toggle}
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
    </div>
  );
}
