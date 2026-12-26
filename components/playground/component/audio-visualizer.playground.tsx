"use client";

import { AudioVisualizer } from "@/components/demo/component/audio-visualizer";
import { asProps } from "@/lib/playground";
import type { PlaygroundHarnessProps } from "@/types/playground.type";

/**
 * Playground harness for AudioVisualizer.
 *
 * Mirrors `components/usage/component/audio-visualizer.usage.tsx` so the
 * studio and the docs page show the same demo. `source` has no control, so
 * both draw the synthetic signal.
 */
export default function AudioVisualizerPlayground({
  values,
}: PlaygroundHarnessProps) {
  const props = asProps(AudioVisualizer, values);

  return (
    <div className="w-full max-w-lg px-6">
      <AudioVisualizer {...props} className="h-48" />
    </div>
  );
}
