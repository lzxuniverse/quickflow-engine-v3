export interface Point2D { x: number; y: number }
export interface Rect extends Point2D { width: number; height: number }
export interface EntityTransform extends Point2D { scale: number }
export interface PortAnchor {
  entityId: string;
  anchorId: string;
  space: 'local' | 'normalized-ui' | 'world' | 'composition';
  position: Point2D;
  visibility: 'visible' | 'clipped' | 'occluded';
}
export interface UiFocusRegion { id: string; bounds: Rect; visibility: 'visible' | 'clipped' }
export interface ViewportState {
  width: number;
  height: number;
  display: Rect;
  safeInsets: { top: number; right: number; bottom: number; left: number };
}
export interface AuthoredBeat {
  id: string;
  durationSec: number;
  transitionOverlapSec?: number;
  cueId?: never;
}
export interface CompiledBeat { id: string; startFrame: number; endFrame: number }
export interface CompiledTimeline { fps: number; durationInFrames: number; beats: readonly CompiledBeat[] }
export type ScalarState = Record<string, string | number | boolean>;
export type Action<S extends ScalarState> = {
  id: string;
  eventId: string;
  field: keyof S & string;
  startFrame: number;
  endFrame: number;
} & ({ kind: 'type'; text: string } | { kind: 'set'; value: S[keyof S] });
export interface ActionTrack<S extends ScalarState> { initial: S; actions: readonly Action<S>[] }
export interface Shot<E extends string = string> {
  id: string;
  eventId: string;
  startFrame: number;
  endFrame: number;
  transitionFrames: number;
  focus: E;
  entities: Record<E, Rect>;
}
export interface AuthoredVariant<E extends string = string> {
  id: string;
  width: number;
  height: number;
  shots: readonly Shot<E>[];
}
export function assertFinite(value: number, label: string): void {
  if (!Number.isFinite(value)) throw new Error(`${label} must be finite`);
}
