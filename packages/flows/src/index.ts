import type { Point2D } from '@qf/core';
import { clamp01 } from '@qf/motion';
export function pointOnPolyline(points: readonly Point2D[], fraction: number): { point: Point2D; angle: number } {
  if (points.length < 2) throw new Error('A flow needs at least two points');
  const lengths = points.slice(1).map((p, i) => Math.hypot(p.x - points[i]!.x, p.y - points[i]!.y));
  const total = lengths.reduce((a, b) => a + b, 0);
  let remaining = total * clamp01(fraction);
  for (let i = 0; i < lengths.length; i++) {
    const a = points[i]!; const b = points[i + 1]!; const length = lengths[i]!;
    if (remaining <= length || i === lengths.length - 1) {
      const t = length === 0 ? 0 : remaining / length;
      return { point: { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }, angle: Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI };
    }
    remaining -= length;
  }
  throw new Error('Invalid flow geometry');
}
