"use client";

import { AudioVisualizer } from "@/components/demo/component/audio-visualizer";

const AudioVisualizerUsage = () => {
  return (
    <div className="w-full max-w-lg px-6">
      {/* No source, so it draws a synthetic signal. Pass an audio element or
          a MediaStream as `source` to draw real audio. */}
      <AudioVisualizer className="h-48" />
    </div>
  );
};

export default AudioVisualizerUsage;
