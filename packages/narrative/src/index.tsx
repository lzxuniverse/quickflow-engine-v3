import { neutralTheme as theme, uiMetrics } from '@qf/tokens';
export function NarrativeOverlay({ title, caption, step, total, width, height, progress }: { title: string; caption: string; step: number; total: number; width: number; height: number; progress: number }) {
  const inset = 72;
  return <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', fontFamily: theme.fontFamily, color: theme.text }}>
    <div style={{ position: 'absolute', top: 48, left: inset, right: inset }}>
      <div style={{ fontSize: 26, letterSpacing: 5, color: theme.muted, marginBottom: 16 }}>CONNECTED ACTIONS <span style={{ color: theme.accent, marginLeft: 25 }}>{String(step).padStart(2, '0')} / {String(total).padStart(2, '0')}</span></div>
      <div style={{ fontSize: uiMetrics.headlineFont, fontWeight: 800, lineHeight: 1.08, maxWidth: width - inset * 2 }}>{title}</div>
      <div style={{ width: 250, height: 6, borderRadius: 4, marginTop: 22, background: `linear-gradient(90deg, ${theme.accent}, ${theme.request})` }} />
    </div>
    <div style={{ position: 'absolute', bottom: 72, left: inset, right: inset, fontSize: uiMetrics.captionFont, lineHeight: 1.17, fontWeight: 600 }}>{caption}</div>
    <div style={{ position: 'absolute', left: inset, top: height - 42, width: width - 2 * inset, height: 6, borderRadius: 4, background: '#42516b' }}><div style={{ width: `${progress * 100}%`, height: '100%', background: `linear-gradient(90deg, ${theme.accent}, ${theme.request})` }} /></div>
  </div>;
}
