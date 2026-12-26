import type { Rect } from '@qf/core';
export const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));
export function progress(frame: number, start: number, end: number): number {
  if (end <= start) throw new Error('Animation end must exceed start');
  return clamp01((frame - start) / (end - start));
}
export const ease = (value: number): number => { const t = clamp01(value); return t * t * (3 - 2 * t); };
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * clamp01(t);
export function interpolateRect(a: Rect, b: Rect, t: number): Rect {
  return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), width: lerp(a.width, b.width, t), height: lerp(a.height, b.height, t) };
}
