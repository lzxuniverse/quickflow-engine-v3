import type { AuthoredVariant, Point2D, Rect, Shot } from '@qf/core';
import { resolveLayout, shotAt } from '@qf/composer';
import { projectPoint } from '@qf/stage';
import { uiMetrics } from '@qf/tokens';
import { timeline } from './story.js';

export type EntityId = 'chat' | 'service' | 'calendar';
const ui = (x: number, y: number, width: number): Rect => ({ x, y, width, height: width * uiMetrics.height / uiMetrics.width });
const object = (x: number, y: number, width: number): Rect => ({ x, y, width, height: width * 1.2 });
const chatFocus = { chat: ui(64, 210, 1080), service: object(1180, 400, 200), calendar: ui(1420, 420, 430) };
const calendarFocus = { chat: ui(64, 430, 350), service: object(470, 420, 200), calendar: ui(720, 210, 1080) };

function shots(): Shot<EntityId>[] {
  return timeline.beats.map((beat, index) => {
    const calendar = index === 2 || index === 3;
    return {
      id: `master-${beat.id}`, eventId: beat.id,
      startFrame: beat.startFrame, endFrame: beat.endFrame,
      transitionFrames: index === 2 || index === 4 ? 24 : 0,
      focus: calendar ? 'calendar' : 'chat',
      entities: calendar ? calendarFocus : chatFocus,
    };
  });
}
export const master: AuthoredVariant<EntityId> = { id: 'master-16x9', width: 1920, height: 1080, shots: shots() };
export function layoutAt(frame: number, override?: Partial<Record<EntityId, Rect>>) {
  return resolveLayout(master, frame, override);
}
const center = (r: Rect): Point2D => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 });
function edgeTowards(rect: Rect, toward: Point2D): Point2D {
  const c = center(rect); const dx = toward.x - c.x; const dy = toward.y - c.y;
  const t = 1 / Math.max(Math.abs(dx) / (rect.width / 2), Math.abs(dy) / (rect.height / 2), 0.00001);
  return { x: c.x + dx * t, y: c.y + dy * t };
}
export function routeAt(frame: number): Point2D[] {
  const layout = layoutAt(frame); const service = center(layout.service);
  return [edgeTowards(layout.chat, service), service, edgeTowards(layout.calendar, service)];
}
export function uiTransform(rect: Rect) { return { x: rect.x, y: rect.y, scale: rect.width / uiMetrics.width }; }
export function entityPort(rect: Rect, localPoint: Point2D) { return projectPoint(localPoint, uiTransform(rect)); }
export const focusAt = (frame: number): EntityId => shotAt(master, frame).focus;
