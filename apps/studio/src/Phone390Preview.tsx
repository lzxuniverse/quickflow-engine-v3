import type { ReactNode } from 'react';
import { neutralTheme as theme } from '@qf/tokens';
import { contain } from '@qf/stage';

// Studio-only inspection wrapper, never registered as a composition or used during rendering.
export function Phone390Preview({ children }: { children: ReactNode }) {
  const display = contain({ width: 1920, height: 1080 }, { x: 40, y: 190, width: 390, height: 219.375 });
  return <div style={{ width: 1920, height: 1080, background: '#060b14', fontFamily: theme.fontFamily, color: theme.text, position: 'relative' }}>
    <div style={{ position: 'absolute', left: 725, top: 40, width: 470, height: 940 }}>
      <div style={{ position: 'absolute', top: 30, left: 40, fontSize: 24, fontWeight: 700 }}>Portrait-phone check</div>
      <div style={{ position: 'absolute', top: 76, left: 40, width: 390, fontSize: 17, color: theme.muted, lineHeight: 1.5 }}>Entire 16:9 master · 390px display width<br />Contain fit · no crop · no reflow</div>
      <div style={{ position: 'absolute', left: 32, top: 154, width: 406, height: 632, border: '1px solid #53627a', borderRadius: 28, boxSizing: 'border-box' }} />
      <div style={{ position: 'absolute', left: display.x, top: display.y, width: display.width, height: display.height, overflow: 'hidden' }}>
        <div style={{ width: 1920, height: 1080, transform: `scale(${display.width / 1920})`, transformOrigin: 'top left' }}>{children}</div>
      </div>
      <div style={{ position: 'absolute', left: 52, top: 455, width: 366, color: theme.muted, fontSize: 19, lineHeight: 1.6 }}>Development preview only.<br /><br />Same master, story and frame. This wrapper is disabled during rendering.<br /><br />390px is a canvas display condition; Studio zoom can further scale it on your screen. Final readability acceptance belongs to the owner.</div>
    </div>
  </div>;
}
