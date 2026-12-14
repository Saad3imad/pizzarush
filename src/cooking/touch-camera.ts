import type { ManagementView } from "../management-view";

type Pixel = { x: number; y: number };

// Record the floor point under the gesture, then hold it under the centroid.
// Rebase when a finger lifts so the remaining finger can continue panning.
export function bindTouchCamera(root: HTMLElement, view: ManagementView) {
  const contacts = new Map<number, Pixel>();
  let origin: Pixel = { x: 0, y: 0 },
    startZoom = 1,
    span = 0;
  let anchor = { x: 0, z: 0 },
    suppress = false;
  function geometry() {
    const [a, b] = contacts.values();
    return b
      ? {
          x: (a.x + b.x) / 2,
          y: (a.y + b.y) / 2,
          span: Math.hypot(a.x - b.x, a.y - b.y),
        }
      : { ...a, span: 0 };
  }
  function rebase() {
    const g = geometry();
    origin = g;
    span = g.span;
    startZoom = view.currentZoom;
    anchor = view.floorPoint(g.x, g.y);
  }
  function reset() {
    contacts.clear();
    suppress = false;
    view.touching = false;
  }
  root.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "touch") return;
    if (!contacts.size) suppress = false;
    const el = e.target as HTMLElement;
    if (!el.matches(".touch-board")) return;
    el.setPointerCapture(e.pointerId);
    contacts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (contacts.size > 1) suppress = true;
    rebase();
  });
  root.addEventListener("pointermove", (e) => {
    if (!contacts.has(e.pointerId)) return;
    contacts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = geometry();
    if (!suppress && Math.hypot(g.x - origin.x, g.y - origin.y) < 7) return;
    suppress = true;
    if(contacts.size===1)view.follow=false;
    view.touching = true;
    view.wide = false;
    view.zoom = view.currentZoom = Math.min(
      3,
      Math.max(0.55, startZoom * (span > 0 ? g.span / span : 1)),
    );
    view.frameCamera();
    const now = view.floorPoint(g.x, g.y);
    view.panX += anchor.x - now.x;
    view.panZ += anchor.z - now.z;
    view.frameCamera();
  });
  function release(e: PointerEvent) {
    if (!contacts.delete(e.pointerId)) return;
    if (contacts.size) rebase();
    else view.touching = false;
  }
  for (const name of [
    "pointercancel",
    "pointerup",
    "lostpointercapture",
  ] as const)
    root.addEventListener(name, release);
  root.addEventListener(
    "click",
    (e) => {
      if (suppress && (e.target as Element).matches(".touch-board")) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    true,
  );
  window.addEventListener("blur", reset);
  window.addEventListener("resize", reset);
}
