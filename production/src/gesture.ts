import type { Point, World } from "./world";
import type { Station } from "./kitchen";
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const middle = (a: Point, b: Point) => ({
  x: (a.x + b.x) / 2,
  y: (a.y + b.y) / 2,
});
export class Gesture {
  previous: Point[] = [];
  origin?: Point;
  cancelled = false;
  private world: () => World | undefined;
  private onTap: (s: Station | "Cat") => void;
  constructor(
    world: () => World | undefined,
    onTap: (s: Station | "Cat") => void,
  ) {
    this.world = world;
    this.onTap = onTap;
  }
  change(points: Point[], end?: Point, cancel = false) {
    const w = this.world(),
      last = this.previous;
    this.previous = points;
    if (cancel) {
      this.cancelled = true;
      this.previous = [];
      return;
    }
    if (!w) return;
    if (!last.length && points.length) {
      this.origin = points[0];
      this.cancelled = false;
    }
    if (points.length > 1) this.cancelled = true;
    if (points.length === 2 && last.length === 2) {
      const a = middle(last[0], last[1]),
        b = middle(points[0], points[1]);
      w.pinch(
        distance(points[0], points[1]) /
          Math.max(1, distance(last[0], last[1])),
        a.x,
        a.y,
      );
      w.drag(b.x - a.x, b.y - a.y);
    } else if (points.length === 1 && last.length === 1) {
      if (this.origin && distance(points[0], this.origin) > 7)
        this.cancelled = true;
      if (this.cancelled)
        w.drag(points[0].x - last[0].x, points[0].y - last[0].y);
    }
    if (
      !points.length &&
      !this.cancelled &&
      last.length &&
      end &&
      this.origin &&
      distance(end, this.origin) < 8
    ) {
      const c = w.project(2.28, 0.5, 3.44),
        s = w.pick(end.x, end.y);
      if (distance(c, end) < Math.max(23, w.scale * 0.56)) this.onTap("Cat");
      else if (s) this.onTap(s);
    }
  }
}
