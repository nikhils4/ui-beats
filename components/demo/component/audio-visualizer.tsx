"use client";

import { useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

type AudioVisualizerVariant = "bars" | "wave" | "radial";

interface AudioVisualizerProps {
  /**
   * Audio to draw: an `<audio>` or `<video>` element, or a `MediaStream` such
   * as a microphone. Leave it out to draw a synthetic signal instead. A file
   * from another site needs `crossOrigin="anonymous"` on the element and CORS
   * headers on the file, or it is left alone and the synthetic signal shows.
   * An address on this site that redirects to another one counts as another
   * site: that cannot be seen in advance, so set `crossOrigin` for it.
   * Once an element playing a file is captured it stays captured, so every
   * file it later plays must meet the same rule, and it should not be reused
   * for a live stream such as a call, which may then play silent.
   */
  source?: HTMLMediaElement | MediaStream | null;
  /** Equalizer bars, a travelling wave, or bars around a ring. */
  variant?: AudioVisualizerVariant;
  /** How many frequency bands to draw. */
  barCount?: number;
  /** Space between bars, in pixels. */
  gap?: number;
  /** Colour at the start of the gradient. Any CSS colour or variable. */
  color?: string;
  /** Colour at the end of the gradient. */
  colorTo?: string;
  /** Gain applied to the signal before drawing. */
  sensitivity?: number;
  /** How slowly levels fall back, from 0 (instant) to just under 1. */
  smoothing?: number;
  /** Draw a fading reflection under the bars. Bars variant only. */
  reflection?: boolean;
  "aria-label"?: string;
  className?: string;
}

interface Live {
  variant: AudioVisualizerVariant;
  barCount: number;
  gap: number;
  sensitivity: number;
  smoothing: number;
  reflection: boolean;
}

interface Analysis {
  analyser: AnalyserNode;
  // Spelled through the method so it compiles on TypeScript before 5.7,
  // where `Uint8Array` is not generic, and on 5.7+, where it is.
  bins: Parameters<AnalyserNode["getByteFrequencyData"]>[0];
  sampleRate: number;
}

/** The instant of the synthetic signal drawn when motion is reduced. */
const STILL_TIME = 2.06;

/*
 * Browsers allow one `MediaElementAudioSourceNode` per element, for the life
 * of the element, and once it exists the element only plays through it. So
 * the node is cached per element, and every element shares one context that
 * is never closed: closing it would silence the element for good.
 */
let sharedContext: AudioContext | null = null;
const elementNodes = new WeakMap<
  HTMLMediaElement,
  MediaElementAudioSourceNode
>();

function isStream(source: unknown): source is MediaStream {
  return typeof MediaStream !== "undefined" && source instanceof MediaStream;
}

/** Which audio tracks a stream carries, to notice when they change. */
function audioTrackKey(stream: MediaStream): string {
  return stream
    .getAudioTracks()
    .map((track) => track.id)
    .join(",");
}

/** Restart a context the browser paused, unless it was closed for good. */
function wake(context: AudioContext) {
  // Covers "suspended" and Safari's "interrupted" after a call or Siri.
  if (context.state !== "running" && context.state !== "closed") {
    void context.resume().catch(() => {});
  }
}

/**
 * Whether capturing this element now could leave it silent: its file is from
 * another site without CORS, or nothing is loaded yet to tell.
 *
 * Media from another origin without CORS plays fine on its own, but Web Audio
 * receives zeros for it. Capturing it anyway would route the element through
 * the graph and leave the user hearing nothing at all, for good.
 */
function isOpaque(element: HTMLMediaElement): boolean {
  // A MediaSource or Blob set as `srcObject` is made on this page.
  if (element.srcObject) return false;
  const src = element.currentSrc || element.src;
  // Nothing loaded yet, so there is no telling what it will play: perhaps a
  // live call, which a captured element may play silent. The component tries
  // again once the element has loaded something.
  if (!src) return true;
  if (element.crossOrigin !== null) return false;
  try {
    const url = new URL(src, window.location.href);
    if (url.protocol === "blob:" || url.protocol === "data:") return false;
    return url.origin !== window.location.origin;
  } catch {
    return false;
  }
}

/** Wire a source into a fresh analyser, or return null if it cannot be. */
function connect(source: HTMLMediaElement | MediaStream) {
  if (typeof AudioContext === "undefined") return null;

  // An element playing a live stream (a camera, or the other side of a call)
  // hands Web Audio silence if captured, so its stream is read directly.
  const stream = isStream(source)
    ? source
    : isStream(source.srcObject)
      ? source.srcObject
      : null;

  if (stream) {
    const context = new AudioContext();
    try {
      // Never routed to the speakers: a microphone would feed back, and an
      // element playing the stream is already audible on its own.
      return { context, input: context.createMediaStreamSource(stream) };
    } catch {
      // A stream with no audio track.
      void context.close();
      return null;
    }
  }

  // Narrows `source` to an element; a stream has already returned above.
  if (isStream(source)) return null;
  let node = elementNodes.get(source);
  if (!node && isOpaque(source)) return null;

  sharedContext ??= new AudioContext();
  const context = sharedContext;
  if (!node) {
    try {
      node = context.createMediaElementSource(source);
    } catch {
      // Already captured by some other audio graph.
      return null;
    }
    node.connect(context.destination);
    elementNodes.set(source, node);
    // Once captured, the element only plays through this context, so the
    // listener that wakes it lives as long as the element, not this component.
    source.addEventListener("play", () => wake(context));
  }
  return { context, input: node };
}

/** Smooth, deterministic value noise in 0–1. */
function noise(x: number, y: number): number {
  const hash = (a: number, b: number) => {
    const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const u = (x - xi) * (x - xi) * (3 - 2 * (x - xi));
  const v = (y - yi) * (y - yi) * (3 - 2 * (y - yi));
  const top = hash(xi, yi) + (hash(xi + 1, yi) - hash(xi, yi)) * u;
  const bottom =
    hash(xi, yi + 1) + (hash(xi + 1, yi + 1) - hash(xi, yi + 1)) * u;
  return top + (bottom - top) * v;
}

/**
 * A spectrum that passes for music at 120 bpm: a kick in the lows, a snare
 * on the backbeat, hats in the highs, and drifting noise for everything else.
 * Pure in `time`, so a frozen clock always draws the same frame.
 */
function synthesize(levels: Float32Array, time: number) {
  const n = levels.length;
  const beat = time * 2;
  const kick = Math.pow(1 - (beat % 1), 4);
  const backbeat = (beat + 1) % 2;
  const snare = backbeat < 1 ? Math.pow(1 - backbeat, 5) : 0;
  const hat = Math.pow(1 - ((time * 4) % 1), 6);

  for (let i = 0; i < n; i += 1) {
    const f = n > 1 ? i / (n - 1) : 0;
    // Broad drift plus per-band jitter, sampled by frequency rather than by
    // index so the shape holds when the bar count changes.
    const body =
      0.12 +
      0.32 * noise(f * 12, time * 1.4) +
      0.3 * noise(f * 40 + 7, time * 6);
    const melody =
      0.28 * Math.max(0, Math.sin(f * Math.PI * 2.5 - time * 1.3)) * (1 - f);
    const level =
      body * (1 - f * 0.5) +
      melody +
      0.6 * kick * Math.exp(-f * 6) +
      0.3 * snare * Math.exp(-((f - 0.5) ** 2) / 0.06) +
      0.18 * hat * Math.max(0, (f - 0.55) / 0.45);
    levels[i] = Math.min(1, level);
  }
}

/** Fold the analyser's linear bins into log-spaced bands, 40 Hz to 16 kHz. */
function readSpectrum(levels: Float32Array, analysis: Analysis) {
  const { analyser, bins, sampleRate } = analysis;
  analyser.getByteFrequencyData(bins);

  const n = levels.length;
  const nyquist = sampleRate / 2;
  const binHz = nyquist / bins.length;
  const low = 40;
  const span = Math.min(16000, nyquist) / low;

  for (let i = 0; i < n; i += 1) {
    const start = Math.floor((low * span ** (i / n)) / binHz);
    const end = Math.max(
      start + 1,
      Math.ceil((low * span ** ((i + 1) / n)) / binHz),
    );
    let peak = 0;
    for (let b = start; b < Math.min(end, bins.length); b += 1) {
      peak = Math.max(peak, bins[b] ?? 0);
    }
    // Music loses energy as it climbs, so the highs get a gentle lift.
    const f = n > 1 ? i / (n - 1) : 0;
    levels[i] = Math.min(1, (peak / 255) ** 1.5 * (1 + f * 0.6));
  }
}

/** A pill-ended rectangle, added to a path. */
function pill(path: Path2D, x: number, y: number, w: number, h: number) {
  const r = Math.min(w / 2, h / 2);
  path.moveTo(x + r, y);
  path.arcTo(x + w, y, x + w, y + h, r);
  path.arcTo(x + w, y + h, x, y + h, r);
  path.arcTo(x, y + h, x, y, r);
  path.arcTo(x, y, x + w, y, r);
  path.closePath();
}

interface Frame {
  context: CanvasRenderingContext2D;
  levels: Float32Array;
  width: number;
  height: number;
  time: number;
  from: string;
  to: string;
  live: Live;
}

function linear(frame: Frame, x0: number, x1: number) {
  const gradient = frame.context.createLinearGradient(x0, 0, x1, 0);
  gradient.addColorStop(0, frame.from);
  gradient.addColorStop(1, frame.to);
  return gradient;
}

function drawBars(frame: Frame) {
  const { context, levels, width, height, live } = frame;
  const n = levels.length;
  const gap = Math.min(live.gap, (width / n) * 0.75);
  const barWidth = Math.max(1, (width - gap * (n - 1)) / n);
  const baseline = live.reflection ? height * 0.72 : height;
  const lift = live.reflection ? 2 : 0;
  const room = baseline - lift - 2;

  const path = new Path2D();
  for (let i = 0; i < n; i += 1) {
    // Never shorter than a dot, so silence still reads as an equalizer.
    const barHeight = Math.max(barWidth, (levels[i] ?? 0) * room);
    pill(
      path,
      i * (barWidth + gap),
      baseline - lift - barHeight,
      barWidth,
      barHeight,
    );
  }

  context.fillStyle = linear(frame, 0, width);
  context.fill(path);

  if (!live.reflection) return;

  context.save();
  context.translate(0, baseline * 2);
  context.scale(1, -1);
  context.globalAlpha = 0.3;
  context.fill(path);
  context.restore();

  // Erase the reflection towards the bottom edge, so it fades into the page.
  const fade = context.createLinearGradient(0, baseline, 0, height);
  fade.addColorStop(0, "rgba(0, 0, 0, 0.1)");
  fade.addColorStop(1, "rgba(0, 0, 0, 1)");
  context.save();
  context.globalCompositeOperation = "destination-out";
  context.fillStyle = fade;
  context.fillRect(0, baseline, width, height - baseline);
  context.restore();
}

/** Back to front: two faint harmonics behind the main line, which is filled. */
const WAVE_LAYERS = [
  {
    cycles: 1.3,
    speed: 0.25,
    scale: 0.55,
    alpha: 0.3,
    width: 1.5,
    fill: false,
  },
  {
    cycles: 3.2,
    speed: -0.45,
    scale: 0.75,
    alpha: 0.5,
    width: 1.5,
    fill: false,
  },
  { cycles: 2.2, speed: 0.6, scale: 1, alpha: 1, width: 3, fill: true },
];

/** A box blur over neighbouring bands, so the wave bends instead of kinking. */
function blur(levels: Float32Array, reach: number): Float32Array {
  const n = levels.length;
  const out = new Float32Array(n);
  for (let i = 0; i < n; i += 1) {
    let sum = 0;
    let count = 0;
    for (let k = Math.max(0, i - reach); k <= Math.min(n - 1, i + reach); k++) {
      sum += levels[k] ?? 0;
      count += 1;
    }
    out[i] = sum / count;
  }
  return out;
}

function drawWave(frame: Frame) {
  const { context, width, height, time } = frame;
  const levels = blur(
    frame.levels,
    Math.max(1, Math.round(frame.levels.length / 12)),
  );
  const n = levels.length;
  const mid = height / 2;
  const amplitude = height / 2 - 4;

  // Cosine-interpolated level at a point along the width, 0–1.
  const envelope = (u: number) => {
    const p = u * (n - 1);
    const i = Math.floor(p);
    const a = levels[i] ?? 0;
    const b = levels[Math.min(i + 1, n - 1)] ?? a;
    const level = a + (b - a) * ((1 - Math.cos((p - i) * Math.PI)) / 2);
    return Math.min(1, level * 1.5);
  };

  const stroke = linear(frame, 0, width);
  context.lineJoin = "round";
  context.lineCap = "round";

  context.globalAlpha = 0.15;
  context.strokeStyle = stroke;
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(0, mid);
  context.lineTo(width, mid);
  context.stroke();

  for (const layer of WAVE_LAYERS) {
    const line = new Path2D();
    const step = Math.max(1, width / 240);
    for (let x = 0; x <= width + step; x += step) {
      const u = Math.min(1, x / width);
      // Pinned to the centre line at both ends, so the wave never clips.
      const taper = Math.sin(Math.PI * u) ** 1.5;
      const y =
        mid +
        Math.sin(Math.PI * 2 * (layer.cycles * u + time * layer.speed)) *
          envelope(u) *
          amplitude *
          layer.scale *
          taper;
      if (x === 0) line.moveTo(0, y);
      else line.lineTo(u * width, y);
    }

    if (layer.fill) {
      const area = new Path2D(line);
      area.lineTo(width, mid);
      area.lineTo(0, mid);
      area.closePath();
      context.globalAlpha = 0.14;
      context.fillStyle = stroke;
      context.fill(area);
    }

    context.globalAlpha = layer.alpha;
    context.lineWidth = layer.width;
    if (layer.fill) {
      context.shadowColor = frame.from;
      context.shadowBlur = 10;
    }
    context.stroke(line);
    context.shadowBlur = 0;
  }

  context.globalAlpha = 1;
}

function drawRadial(frame: Frame) {
  const { context, levels, width, height, time, live } = frame;
  const n = levels.length;
  const cx = width / 2;
  const cy = height / 2;
  const radius = Math.max(8, Math.min(width, height) / 2 - 4);
  const inner = radius * 0.38;

  const spacing = (Math.PI * 2 * inner) / n;
  // The gap is honoured only while the bars stay legible around the ring.
  const lineWidth = Math.min(
    10,
    Math.max(1.5, spacing * 0.45, spacing - live.gap),
  );
  const start = inner + lineWidth / 2 + 3;
  const reach = radius - start - lineWidth / 2;
  const turn = time * 0.06;

  const path = new Path2D();
  for (let j = 0; j < n; j += 1) {
    // Spectrum runs down both sides from the top, so there is no seam where
    // the highs would meet the lows.
    const index = j < n / 2 ? j * 2 : (n - 1 - j) * 2 + 1;
    const level = levels[Math.min(index, n - 1)] ?? 0;
    const angle = -Math.PI / 2 + turn + (j / n) * Math.PI * 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const end = start + level * reach;
    path.moveTo(cx + cos * start, cy + sin * start);
    path.lineTo(cx + cos * end, cy + sin * end);
  }

  const gradient = context.createRadialGradient(cx, cy, inner, cx, cy, radius);
  gradient.addColorStop(0, frame.from);
  gradient.addColorStop(1, frame.to);

  context.lineWidth = 1;
  context.strokeStyle = frame.from;
  context.globalAlpha = 0.3;
  context.beginPath();
  context.arc(cx, cy, inner, 0, Math.PI * 2);
  context.stroke();

  // An inner ring that swells with the bass.
  const bass = ((levels[0] ?? 0) + (levels[1] ?? 0) + (levels[2] ?? 0)) / 3;
  context.globalAlpha = 0.15 + bass * 0.35;
  context.lineWidth = 1.5;
  context.strokeStyle = gradient;
  context.beginPath();
  context.arc(cx, cy, inner * (0.55 + bass * 0.25), 0, Math.PI * 2);
  context.stroke();

  context.globalAlpha = 1;
  context.strokeStyle = gradient;
  context.lineWidth = lineWidth;
  context.lineCap = "round";
  context.stroke(path);
}

const DRAW: Record<AudioVisualizerVariant, (frame: Frame) => void> = {
  bars: drawBars,
  wave: drawWave,
  radial: drawRadial,
};

/**
 * A canvas audio visualizer: equalizer bars, a travelling wave, or a ring.
 *
 * Given a media element or a stream it reads a Web Audio `AnalyserNode`;
 * without one it draws a synthetic signal, so it is never a dead rectangle in
 * a demo. Colours are resolved from CSS on hidden probes, so `currentColor`
 * and theme variables work. They are re-read when the props change, when an
 * attribute on `<html>` changes (a theme class) and when the OS switches
 * between light and dark.
 *
 * Props are read through a ref inside the loop, so dragging a control does
 * not restart it. With reduced motion it draws one still frame instead.
 */
export function AudioVisualizer({
  source,
  variant = "bars",
  barCount = 48,
  gap = 4,
  color = "var(--brand)",
  colorTo = "var(--accent-pink)",
  sensitivity = 1,
  smoothing = 0.75,
  reflection = true,
  "aria-label": ariaLabel = "Audio visualizer",
  className = "",
}: AudioVisualizerProps) {
  const prefersReducedMotion = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fromRef = useRef<HTMLSpanElement>(null);
  const toRef = useRef<HTMLSpanElement>(null);
  const analysisRef = useRef<Analysis | null>(null);
  const colorsRef = useRef({ from: "currentColor", to: "currentColor" });
  const redrawRef = useRef<(() => void) | null>(null);
  const liveRef = useRef<Live>({
    variant,
    barCount,
    gap,
    sensitivity,
    smoothing,
    reflection,
  });

  // Canvas cannot read `currentColor` or a CSS variable, so the hidden probes
  // resolve them the way the page would. Read on change, not every frame.
  const readColors = useCallback(() => {
    const from = fromRef.current
      ? getComputedStyle(fromRef.current).color
      : "currentColor";
    const to = toRef.current ? getComputedStyle(toRef.current).color : from;
    colorsRef.current = { from, to };
  }, []);

  useEffect(() => {
    readColors();
    liveRef.current = {
      variant,
      barCount,
      gap,
      sensitivity,
      smoothing,
      reflection,
    };
    // Only set while motion is reduced, when nothing else would repaint.
    redrawRef.current?.();
  }, [
    readColors,
    variant,
    barCount,
    gap,
    sensitivity,
    smoothing,
    reflection,
    color,
    colorTo,
  ]);

  useEffect(() => {
    if (!source) return;
    let teardown: (() => void) | null = null;
    let watched: MediaStream | null = null;
    let poll = 0;

    const attach = () => {
      const stream = isStream(source)
        ? source
        : isStream(source.srcObject)
          ? source.srcObject
          : null;
      if (stream) {
        // A Web Audio node stays on the track it was made from, so any change
        // to the audio tracks re-wires. The browser only fires `addtrack` and
        // `removetrack` for changes it makes, not for `addTrack()` or
        // `removeTrack()` from page code, hence the check on a timer as well.
        const wired = audioTrackKey(stream);
        watched = stream;
        stream.addEventListener("addtrack", onTrackEvent);
        stream.addEventListener("removetrack", onTrackEvent);
        poll = window.setInterval(() => {
          if (audioTrackKey(stream) !== wired) reattach();
        }, 500);
        // Web Audio rejects a stream with no audio track: wait for one.
        if (stream.getAudioTracks().length === 0) return;
      }

      const connection = connect(source);
      if (!connection) return;

      const { context, input } = connection;
      const analyser = context.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.5;
      analyser.minDecibels = -90;
      analyser.maxDecibels = -15;
      input.connect(analyser);

      analysisRef.current = {
        analyser,
        bins: new Uint8Array(analyser.frequencyBinCount),
        sampleRate: context.sampleRate,
      };

      // A context created before any user gesture starts suspended.
      const resume = () => wake(context);
      resume();
      const gestures = ["pointerdown", "keydown"] as const;
      for (const type of gestures) window.addEventListener(type, resume);
      // A still frame drawn before the source arrived is now the wrong one.
      redrawRef.current?.();

      teardown = () => {
        for (const type of gestures) window.removeEventListener(type, resume);
        analysisRef.current = null;
        redrawRef.current?.();
        input.disconnect(analyser);
        // The shared context outlives us; a stream's own context does not.
        if (context !== sharedContext) void context.close();
      };
    };

    function detach() {
      teardown?.();
      teardown = null;
      window.clearInterval(poll);
      watched?.removeEventListener("addtrack", onTrackEvent);
      watched?.removeEventListener("removetrack", onTrackEvent);
      watched = null;
    }

    function reattach() {
      detach();
      attach();
    }

    // A video track coming or going (a camera switched on) is no reason to
    // drop the audio context and risk it restarting paused.
    function onTrackEvent(event: Event) {
      if ((event as MediaStreamTrackEvent).track?.kind === "audio") reattach();
    }

    attach();
    if (isStream(source)) return detach;

    // An element can change what it plays: a new `srcObject` after a call
    // reconnects, or a first file after mounting empty, which could not be
    // checked for cross-origin until now. Each load starts with this event.
    // Clearing it (a call ending) loads nothing, so only `emptied` fires.
    source.addEventListener("loadstart", reattach);
    source.addEventListener("emptied", reattach);
    return () => {
      source.removeEventListener("loadstart", reattach);
      source.removeEventListener("emptied", reattach);
      detach();
    };
  }, [source]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    let width = 0;
    let height = 0;
    let ratio = 1;
    let levels = new Float32Array(0);
    let target = new Float32Array(0);
    let primed = false;

    const resize = () => {
      ratio = window.devicePixelRatio || 1;
      const bounds = canvas.getBoundingClientRect();
      width = bounds.width;
      height = bounds.height;
      // Back the canvas at device resolution, then draw in CSS pixels.
      canvas.width = Math.max(1, Math.round(width * ratio));
      canvas.height = Math.max(1, Math.round(height * ratio));
    };

    const paint = (time: number, delta: number, still: boolean) => {
      const live = liveRef.current;
      const n = Math.max(2, Math.min(256, Math.round(live.barCount)));
      if (levels.length !== n) {
        levels = new Float32Array(n);
        target = new Float32Array(n);
        primed = false;
      }

      const analysis = analysisRef.current;
      // A still frame cannot honestly show live audio, so with a real source
      // connected it shows a quiet one rather than a made-up spectrum.
      if (still && analysis) target.fill(0);
      else if (analysis) readSpectrum(target, analysis);
      else synthesize(target, time);

      // Fast attack, eased release: bars jump to a hit and settle after it.
      // At 1 levels would never fall, and above it they would run away.
      const smooth = Math.min(0.99, Math.max(0, live.smoothing));
      const fall = 1 - Math.pow(smooth, delta * 60);
      const rise = 1 - Math.pow(smooth * 0.3, delta * 60);
      for (let i = 0; i < n; i += 1) {
        const next = Math.min(1, (target[i] ?? 0) * live.sensitivity);
        const current = levels[i] ?? 0;
        levels[i] =
          primed && !still
            ? current + (next - current) * (next > current ? rise : fall)
            : next;
      }
      primed = true;

      if (window.devicePixelRatio !== ratio) resize();
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);
      if (width < 1 || height < 1) return;

      const { from, to } = colorsRef.current;
      context.save();
      DRAW[live.variant]({
        context,
        levels,
        width,
        height,
        time,
        from,
        to,
        live,
      });
      context.restore();
    };

    resize();
    readColors();

    if (prefersReducedMotion) {
      const still = () => {
        resize();
        paint(STILL_TIME, 0, true);
      };
      still();
      redrawRef.current = still;

      const observer =
        typeof ResizeObserver === "undefined"
          ? null
          : new ResizeObserver(still);
      observer?.observe(canvas);
      // A theme switch changes the resolved colours but not this component.
      const recolor = () => {
        readColors();
        still();
      };
      const theme = new MutationObserver(recolor);
      theme.observe(document.documentElement, { attributes: true });
      const scheme = window.matchMedia("(prefers-color-scheme: dark)");
      scheme.addEventListener("change", recolor);

      return () => {
        redrawRef.current = null;
        observer?.disconnect();
        theme.disconnect();
        scheme.removeEventListener("change", recolor);
      };
    }

    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(resize);
    observer?.observe(canvas);
    const theme = new MutationObserver(readColors);
    theme.observe(document.documentElement, { attributes: true });
    const scheme = window.matchMedia("(prefers-color-scheme: dark)");
    scheme.addEventListener("change", readColors);

    // Off screen there is nothing to see, so there is nothing to draw.
    let visible = true;
    const intersection =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([entry]) => {
            visible = entry?.isIntersecting ?? true;
          });
    intersection?.observe(canvas);

    let frame = 0;
    let previous = 0;
    const tick = (now: number) => {
      // Clamped so a tab coming back from the background does not lurch.
      const delta = previous ? Math.min((now - previous) / 1000, 0.1) : 0;
      previous = now;
      if (visible) paint(now / 1000, delta, false);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      theme.disconnect();
      scheme.removeEventListener("change", readColors);
      intersection?.disconnect();
    };
  }, [prefersReducedMotion, readColors]);

  return (
    <div
      role="img"
      aria-label={ariaLabel}
      className={cn("relative h-40 w-full", className)}
    >
      <canvas ref={canvasRef} className="absolute inset-0 size-full" />
      <span ref={fromRef} hidden style={{ color }} />
      <span ref={toRef} hidden style={{ color: colorTo }} />
    </div>
  );
}

export default AudioVisualizer;
