import type { ComponentConfig } from "@/types/component-config.type";

const AudioVisualizerContent: ComponentConfig = {
  name: "audio-visualizer",
  category: "component",
  title: "Audio Visualizer",
  description:
    "The AudioVisualizer component draws live audio on a canvas as equalizer bars, a travelling wave or a ring of bars, reading an audio element or microphone through the Web Audio API and falling back to a synthetic signal when it has none.",
  addedAt: "2026-12-17",
  whenToUse:
    "Beside a podcast player, a voice recorder or a call screen, to show that sound is actually flowing. Without a source it makes a lively hero accent, but it repaints every frame, so use one per view.",
  props: [
    {
      prop: "source",
      type: "HTMLMediaElement | MediaStream | null",
      defaultValue: "-",
      description:
        "An audio or video element, or a stream such as the microphone. Files from another site, or redirected to one, need crossOrigin and CORS. Omit it for a synthetic signal",
    },
    {
      prop: "variant",
      type: "'bars' | 'wave' | 'radial'",
      defaultValue: "'bars'",
      description: "Equalizer bars, a travelling wave, or bars around a ring",
    },
    {
      prop: "barCount",
      type: "number",
      defaultValue: "48",
      description: "How many frequency bands to draw",
    },
    {
      prop: "gap",
      type: "number",
      defaultValue: "4",
      description: "Space between bars, in pixels",
    },
    {
      prop: "color",
      type: "string",
      defaultValue: "'var(--brand)'",
      description:
        "Start of the gradient. Any CSS colour, variable or currentColor",
    },
    {
      prop: "colorTo",
      type: "string",
      defaultValue: "'var(--accent-pink)'",
      description: "End of the gradient",
    },
    {
      prop: "sensitivity",
      type: "number",
      defaultValue: "1",
      description: "Gain applied to the signal before drawing",
    },
    {
      prop: "smoothing",
      type: "number",
      defaultValue: "0.75",
      description: "How slowly levels fall back, from 0 (instant) to 0.99",
    },
    {
      prop: "reflection",
      type: "boolean",
      defaultValue: "true",
      description: "Draw a fading reflection under the bars",
    },
    {
      prop: "aria-label",
      type: "string",
      defaultValue: "'Audio visualizer'",
      description: "Accessible name for the canvas",
    },
    {
      prop: "className",
      type: "string",
      defaultValue: "''",
      description: "Additional CSS classes. Set the height here",
    },
  ],
  credits: {
    name: "Claude Code",
    url: "https://claude.com/claude-code",
    kind: "tool",
  },
  playground: {
    ranges: {
      barCount: { min: 8, max: 128, step: 1 },
      gap: { min: 0, max: 12, step: 1, unit: "px" },
      sensitivity: { min: 0.2, max: 3, step: 0.1 },
      smoothing: { min: 0, max: 0.95, step: 0.01 },
    },
  },
};

export default AudioVisualizerContent;
