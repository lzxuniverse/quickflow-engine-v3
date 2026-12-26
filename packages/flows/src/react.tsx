import type { Point2D } from '@qf/core';
import { pointOnPolyline } from './index.js';
export function DataFlow({ points, color, active, progress, width, height, label }: { points: readonly Point2D[]; color: string; active: boolean; progress: number; width: number; height: number; label: string }) {
  const packet = pointOnPolyline(points, progress);
  const line = points.map((p) => `${p.x},${p.y}`).join(' ');
  return <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: 'absolute', inset: 0, overflow: 'visible', pointerEvents: 'none' }} aria-label={label}>
    <polyline points={line} fill="none" stroke="#040c18" strokeWidth="18" strokeLinejoin="round" />
    <polyline points={line} fill="none" stroke={active ? color : '#415572'} strokeWidth={active ? 7 : 5} strokeLinejoin="round" strokeLinecap="round" />
    {active ? <g transform={`translate(${packet.point.x},${packet.point.y}) rotate(${packet.angle})`}>
      <ellipse rx="32" ry="20" fill={color} opacity="0.2" /><path d="M-18 -13L0 -13L19 0L0 13L-18 13L-4 0Z" fill={color} stroke="#fff" strokeWidth="2" />
    </g> : null}
  </svg>;
}
