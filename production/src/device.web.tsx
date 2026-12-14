import { useLayoutEffect, useRef, useState } from "react";
import type { Point } from "./world";
import type { Cue } from "./kitchen";
import type { SurfaceProps } from "./device";
import tap from "../assets/sounds/tap.wav";
import pop from "../assets/sounds/pop.wav";
import bell from "../assets/sounds/bell.wav";
import sale from "../assets/sounds/sale.wav";
import fire from "../assets/sounds/fire.wav";
import flour from "../assets/sounds/flour.wav";
import cat from "../assets/sounds/cat.wav";
import pour from "../assets/sounds/pour.wav";
import box from "../assets/sounds/box.wav";
import music from "../assets/sounds/music.wav";
const sounds = { tap, pop, bell, sale, fire, flour, cat, pour, box, music };
const bank = new Map<Cue, HTMLAudioElement>();
export const store = {
  async getItem(k: string) {
    return localStorage.getItem(k);
  },
  async setItem(k: string, v: string) {
    localStorage.setItem(k, v);
  },
};
export function play(s: Cue) {
  let a = bank.get(s);
  if (!a) {
    a = new Audio(sounds[s]);
    bank.set(s, a);
  }
  if (s === "music") {
    a.loop = true;
    a.volume = 0.33;
  } else a.currentTime = 0;
  void a.play().catch(() => {});
}
export function silence() {
  bank.forEach((a) => a.pause());
}
export const debugMode = import.meta.env.DEV || import.meta.env.MODE === "test";
export const native = false;
function measure() {
  const v = window.visualViewport,
    probe = document.getElementById("edges")!,
    style = getComputedStyle(probe);
  const width = Math.round(v?.width || innerWidth),
    height = Math.round(v?.height || innerHeight);
  Object.assign(document.getElementById("root")!.style, {
    left: (v?.offsetLeft || 0) + "px",
    top: (v?.offsetTop || 0) + "px",
    width: width + "px",
    height: height + "px",
  });
  return {
    width,
    height,
    top: parseFloat(style.paddingTop),
    bottom: parseFloat(style.paddingBottom),
    left: parseFloat(style.paddingLeft),
    right: parseFloat(style.paddingRight),
  };
}
export function useScreen() {
  const [s, set] = useState(measure);
  useLayoutEffect(() => {
    const update = () => set(measure());
    const targets = [window, window.visualViewport, document];
    const events = [
      "resize",
      "scroll",
      "orientationchange",
      "pageshow",
      "visibilitychange",
      "focusin",
      "focusout",
    ];
    targets.forEach((t) =>
      events.forEach((e) => t?.addEventListener(e, update)),
    );
    const ro = new ResizeObserver(update);
    ro.observe(document.getElementById("edges")!);
    update();
    return () => {
      ro.disconnect();
      targets.forEach((t) =>
        events.forEach((e) => t?.removeEventListener(e, update)),
      );
    };
  }, []);
  return s;
}
export function Surface({ gesture, ready, fail }: SurfaceProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!,
      gl = el.getContext("webgl2", { antialias: true, alpha: false });
    if (!gl) {
      fail();
      return;
    }
    const pointers = new Map<number, Point>();
    let lossCount = 0;
    function lost(e: Event) {
      e.preventDefault();
      cancel();
      if (lossCount++ > 0) {
        fail();
        return;
      }
      window.setTimeout(() => {
        if (el.isConnected && gl?.isContextLost()) fail();
      }, 2200);
    }
    function restore() {
      if (el.isConnected && gl) ready(gl, () => {});
    }
    function pointer(e: PointerEvent) {
      const rect = el.getBoundingClientRect(),
        p = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      if (e.type === "pointerdown") {
        el.setPointerCapture(e.pointerId);
        pointers.set(e.pointerId, p);
      }
      if (!pointers.has(e.pointerId)) return;
      if (e.type === "pointermove") pointers.set(e.pointerId, p);
      if (e.type === "pointerup") pointers.delete(e.pointerId);
      if (e.type === "pointercancel" || e.type === "lostpointercapture") {
        cancel();
        return;
      }
      gesture.change(
        [...pointers.values()],
        e.type === "pointerup" ? p : undefined,
      );
    }
    function cancel() {
      pointers.clear();
      gesture.change([], undefined, true);
    }
    const keys = [
      "pointerdown",
      "pointermove",
      "pointerup",
      "pointercancel",
      "lostpointercapture",
    ] as const;
    keys.forEach((k) => el.addEventListener(k, pointer));
    window.addEventListener("blur", cancel);
    el.addEventListener("webglcontextlost", lost);
    el.addEventListener("webglcontextrestored", restore);
    ready(gl, () => {});
    return () => {
      keys.forEach((k) => el.removeEventListener(k, pointer));
      window.removeEventListener("blur", cancel);
      el.removeEventListener("webglcontextlost", lost);
      el.removeEventListener("webglcontextrestored", restore);
    };
  }, [gesture, ready, fail]);
  return (
    <canvas
      ref={ref}
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        touchAction: "none",
        display: "block",
      }}
      aria-label="Basil Street pizzeria"
    />
  );
}
