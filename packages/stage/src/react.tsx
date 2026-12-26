import type { CSSProperties, ReactNode } from 'react';
import type { Rect } from '@qf/core';
import { neutralTheme } from '@qf/tokens';
export function WorldStage({ width, height, children }: { width: number; height: number; children: ReactNode }) {
  return <div style={{ width, height, position: 'relative', overflow: 'hidden', background: `radial-gradient(ellipse at 55% 42%, #26314c 0%, ${neutralTheme.background} 75%)`, color: neutralTheme.text, fontFamily: neutralTheme.fontFamily }}>
    <div style={{ position: 'absolute', inset: 0, backgroundImage: 'linear-gradient(#718bb010 1px, transparent 1px), linear-gradient(90deg, #718bb010 1px, transparent 1px)', backgroundSize: '100px 100px', transform: 'perspective(900px) rotateX(62deg) scale(2)', transformOrigin: '50% 90%' }} />
    {children}
  </div>;
}
export function EntityPlacement({ rect, designWidth, designHeight, children, style }: { rect: Rect; designWidth: number; designHeight: number; children: ReactNode; style?: CSSProperties }) {
  const scale = rect.width / designWidth;
  if (Math.abs(rect.height - designHeight * scale) > 0.1) throw new Error('EntityPlacement requires uniform scale');
  return <div style={{ position: 'absolute', left: rect.x, top: rect.y, width: designWidth, height: designHeight, transform: `scale(${scale})`, transformOrigin: 'top left', ...style }}>{children}</div>;
}
export function SafeZoneGuide({ rect }: { rect: Rect }) {
  return <div style={{ position: 'absolute', ...rect, left: rect.x, top: rect.y, border: '2px dashed #ffbd59', pointerEvents: 'none', boxSizing: 'border-box', zIndex: 20 }} />;
}
