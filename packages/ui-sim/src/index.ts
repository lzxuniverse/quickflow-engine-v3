import type { ActionTrack, Rect, ScalarState, UiFocusRegion } from '@qf/core';
import { progress } from '@qf/motion';
export function evaluateActions<S extends ScalarState>(track: ActionTrack<S>, frame: number): S {
  if (!Number.isFinite(frame)) throw new Error('frame must be finite');
  const state = { ...track.initial };
  for (const action of track.actions) {
    if (action.startFrame < 0 || action.endFrame <= action.startFrame) throw new Error(`Invalid action range: ${action.id}`);
    if (frame < action.startFrame) continue;
    if (action.kind === 'set') state[action.field] = action.value as S[keyof S & string];
    else {
      const graphemes = [...new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(action.text)].map((s) => s.segment);
      state[action.field] = graphemes.slice(0, Math.floor(progress(frame, action.startFrame, action.endFrame) * graphemes.length)).join('') as S[keyof S & string];
    }
  }
  return state;
}
export function resolveFocus(id: string, bounds: Rect, viewport: Rect, scrollY = 0): UiFocusRegion {
  const x = Math.max(viewport.x, bounds.x); const y = Math.max(viewport.y, bounds.y - scrollY);
  const right = Math.min(viewport.x + viewport.width, bounds.x + bounds.width);
  const bottom = Math.min(viewport.y + viewport.height, bounds.y - scrollY + bounds.height);
  return { id, visibility: right > x && bottom > y ? 'visible' : 'clipped', bounds: { x: (x - viewport.x) / viewport.width, y: (y - viewport.y) / viewport.height, width: Math.max(0, right - x) / viewport.width, height: Math.max(0, bottom - y) / viewport.height } };
}
export const chatRegions = Object.freeze({ question: { x: 48, y: 168, width: 904, height: 190 }, answer: { x: 48, y: 388, width: 904, height: 174 } });
export const calendarRowBounds = (index: number): Rect => ({ x: 48, y: 216 + index * 116, width: 904, height: 100 });
