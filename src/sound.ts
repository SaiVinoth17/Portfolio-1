import { useEffect, useState, useRef } from "react";
import { travel } from "./path";

const tracks = {
  amb_stage1: 0.55,
  "amb_stage2-3": 0.55,
  "amb_stage4-5": 1,
  amb_stage5: 0.7,
  "fx_loader-drag": 0.255,
  "fx_hand-entry": 0.8,
  fx_whoosh: 0.6,
  fx_click: 0.25,
  fx_loader: 0.8,
  "fx_xp-topup": 0.35,
  fx_tunnel: 1,
  "fx_glass-shatter": 0.85,
  "fx_hold-button": 0.75,
  "fx_money-burn": 0.05,
};
type Track = keyof typeof tracks;
const cues: [number, Track][] = [
  [0.05, "fx_loader"],
  [0.59, "fx_hand-entry"],
  [1.34, "fx_whoosh"],
  [1.51, "fx_glass-shatter"],
  [2.45, "fx_whoosh"],
  [3.36, "fx_tunnel"],
  [4.55, "fx_whoosh"],
];
export function useSound(enabled: boolean) {
  const [muted, setMuted] = useState(false);
  const restart = useRef(false);
  function mute(next: boolean) {
    restart.current = !next;
    setMuted(next);
  }
  useEffect(() => {
    if (!enabled || muted || !window.AudioContext) return;
    const controller = new AbortController(),
      options = { signal: controller.signal, capture: true };
    let ctx: AudioContext | undefined,
      frame = 0,
      prev = travel.position,
      closed = false;
    const clips = new Map<Track, Promise<AudioBuffer>>();
    const sources = new Map<
      Track,
      { node: AudioBufferSourceNode; gain: GainNode }
    >();
    function stop(id: Track, fade = 0) {
      const v = sources.get(id);
      if (!v || !ctx) return;
      sources.delete(id);
      if (v.node.buffer) v.node.stop(ctx.currentTime + fade);
      else {
        v.node.disconnect();
        v.gain.disconnect();
      }
    }
    function play(id: Track, loop = false, rate = 1) {
      if (!ctx || closed || document.hidden) return;
      const context = ctx;
      stop(id);
      const node = context.createBufferSource(),
        gain = context.createGain();
      node.loop = loop;
      node.playbackRate.value = rate;
      gain.gain.value = loop ? 0 : tracks[id] * 0.4;
      node.connect(gain).connect(context.destination);
      sources.set(id, { node, gain });
      node.onended = () => {
        if (sources.get(id)?.node === node) sources.delete(id);
        node.disconnect();
        gain.disconnect();
      };
      if (!clips.has(id))
        clips.set(
          id,
          fetch("/reference/assets/audio/" + id + ".mp3", {
            signal: controller.signal,
          })
            .then((r) => r.arrayBuffer())
            .then((b) => context.decodeAudioData(b)),
        );
      clips
        .get(id)!
        .then((buffer) => {
          if (closed || sources.get(id)?.node !== node) return;
          node.buffer = buffer;
          if (id === "fx_hold-button")
            node.playbackRate.value =
              buffer.duration / (travel.holdDuration / 1000);
          node.start();
        })
        .catch(() => {
          clips.delete(id);
          sources.delete(id);
        });
    }
    function level(id: Track, target: number, seconds: number) {
      if (!ctx) return;
      if (target > 0 && !sources.has(id)) play(id, true);
      const voice = sources.get(id);
      if (!voice) return;
      const gain = voice.gain.gain;
      if (!target && gain.value < 0.0001) {
        stop(id);
        return;
      }
      gain.setTargetAtTime(
        0.4 * tracks[id] * target,
        ctx.currentTime,
        seconds / 4,
      );
    }
    function tick() {
      const p = travel.position;
      for (const [at, id] of cues)
        if (prev < at && p >= at)
          play(id, false, id === "fx_tunnel" ? 1 / 3 : 1);
      const blend = Math.min(
        1,
        Math.max(0, (p - 1.31) * 4, p > 0.65 && p < 1.5 ? travel.pose : 0),
      );
      level("amb_stage1", 1 - blend, blend ? 2.5 : 1.5);
      level("amb_stage2-3", p < 3.42 ? blend : 0, 1.5);
      level("fx_money-burn", p > 2.5 && p < 2.91 ? 1 : 0, 0.25);
      level("amb_stage4-5", p >= 3.42 && p < 4.74 ? 1 : 0, 2);
      level("amb_stage5", p >= 4.74 ? 1 : 0, 2);
      level("fx_loader-drag", travel.tracing && p < 0.2 ? 1 : 0, 0.14);
      prev = p;
      frame = requestAnimationFrame(tick);
    }
    function unlock(e: Event) {
      if ((e.target as Element)?.closest?.(".sound")) return;
      if (!ctx) {
        ctx = new AudioContext();
        prev = travel.position;
        tick();
      }
      if (ctx.state === "suspended") void ctx.resume();
    }
    if (restart.current) {
      restart.current = false;
      unlock(new Event("sound"));
    }
    function visibility() {
      if (ctx) void (document.hidden ? ctx.suspend() : ctx.resume());
    }
    function hold() {
      play("fx_hold-button");
    }
    function release() {
      level("fx_hold-button", 0, 0.08);
      stop("fx_hold-button", 0.085);
    }
    window.addEventListener("pointerdown", unlock, options);
    window.addEventListener("keydown", unlock, options);
    window.addEventListener(
      "click",
      (e) => {
        const el = (e.target as Element).closest("button,a");
        if (el) play(el.matches(".spark") ? "fx_xp-topup" : "fx_click");
      },
      options,
    );
    window.addEventListener("charge", hold, options);
    window.addEventListener("releasecharge", release, options);
    document.addEventListener("visibilitychange", visibility, options);
    return () => {
      closed = true;
      controller.abort();
      cancelAnimationFrame(frame);
      if (ctx) void ctx.close();
    };
  }, [enabled, muted]);
  return { muted, mute };
}
