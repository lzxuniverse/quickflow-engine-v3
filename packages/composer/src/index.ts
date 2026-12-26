import type { AuthoredBeat, AuthoredVariant, CompiledTimeline, Rect, Shot } from '@qf/core';
import { ease, interpolateRect, progress } from '@qf/motion';
export function compileSceneTimeline(beats: readonly AuthoredBeat[], fps: number): CompiledTimeline {
  if (!Number.isFinite(fps) || fps <= 0 || beats.length === 0) throw new Error('Timeline needs positive fps and beats');
  let cursorSec = 0; const seen = new Set<string>();
  const compiled = beats.map((beat, index) => {
    if (seen.has(beat.id)) throw new Error(`Duplicate beat: ${beat.id}`);
    seen.add(beat.id);
    if ('cueId' in beat) throw new Error(`${beat.id}: cue alignment is deferred; use fixed duration only`);
    if (!Number.isFinite(beat.durationSec) || beat.durationSec <= 0) throw new Error(`${beat.id}: positive duration required`);
    const overlap = beat.transitionOverlapSec ?? 0;
    const next = beats[index + 1];
    if (!Number.isFinite(overlap) || overlap < 0 || overlap >= beat.durationSec || (overlap > 0 && (!next || overlap >= next.durationSec))) throw new Error(`${beat.id}: impossible overlap`);
    const startFrame = Math.round(cursorSec * fps); const endSec = cursorSec + beat.durationSec; const endFrame = Math.round(endSec * fps);
    if (endFrame <= startFrame) throw new Error(`${beat.id}: duration collapses at this fps`);
    cursorSec = endSec - overlap;
    return { id: beat.id, startFrame, endFrame };
  });
  return { fps, durationInFrames: compiled.at(-1)!.endFrame, beats: compiled };
}
export function shotAt<E extends string>(variant: AuthoredVariant<E>, frame: number): Shot<E> {
  const shot = variant.shots.find((s) => frame >= s.startFrame && frame < s.endFrame);
  if (!shot) throw new Error(`No authored shot in ${variant.id} at frame ${frame}`);
  return shot;
}
export function resolveLayout<E extends string>(variant: AuthoredVariant<E>, frame: number, override?: Partial<Record<E, Rect>>, assisted?: Partial<Record<E, Rect>>): Record<E, Rect> {
  const shot = shotAt(variant, frame); const index = variant.shots.indexOf(shot); const previous = variant.shots[Math.max(0, index - 1)]!;
  const t = shot.transitionFrames > 0 ? ease(progress(frame, shot.startFrame, shot.startFrame + shot.transitionFrames)) : 1;
  const result = {} as Record<E, Rect>;
  for (const id of Object.keys(shot.entities) as E[]) result[id] = override?.[id] ?? interpolateRect(previous.entities[id], shot.entities[id], t);
  // Assisted placement only fills absent keys; it never overwrites an authored entity.
  for (const id of Object.keys(assisted ?? {}) as E[]) if (!(id in result)) result[id] = assisted![id]!;
  return result;
}
export function renderRegistry<K extends string, R>(order: readonly K[], renderers: Record<K, () => R>): R[] {
  return order.map((key) => renderers[key]());
}
