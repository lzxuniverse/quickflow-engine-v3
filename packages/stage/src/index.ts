import type { EntityTransform, Point2D, Rect, UiFocusRegion } from '@qf/core';
export function contain(source: { width: number; height: number }, target: Rect): Rect {
  if (source.width <= 0 || source.height <= 0 || target.width <= 0 || target.height <= 0) throw new Error('Contain dimensions must be positive');
  const scale = Math.min(target.width / source.width, target.height / source.height);
  const width = source.width * scale; const height = source.height * scale;
  return { x: target.x + (target.width - width) / 2, y: target.y + (target.height - height) / 2, width, height };
}
export function projectPoint(point: Point2D, transform: EntityTransform): Point2D {
  return { x: transform.x + point.x * transform.scale, y: transform.y + point.y * transform.scale };
}
export function projectRect(rect: Rect, transform: EntityTransform): Rect {
  return { ...projectPoint(rect, transform), width: rect.width * transform.scale, height: rect.height * transform.scale };
}
export function projectFocus(focus: UiFocusRegion, localSize: { width: number; height: number }, transform: EntityTransform): Rect {
  return projectRect({ x: focus.bounds.x * localSize.width, y: focus.bounds.y * localSize.height, width: focus.bounds.width * localSize.width, height: focus.bounds.height * localSize.height }, transform);
}
export function inside(inner: Rect, outer: Rect, epsilon = 0.001): boolean {
  return inner.x >= outer.x - epsilon && inner.y >= outer.y - epsilon && inner.x + inner.width <= outer.x + outer.width + epsilon && inner.y + inner.height <= outer.y + outer.height + epsilon;
}
