import type { ReactNode } from 'react';
import { neutralTheme as theme, uiMetrics } from '@qf/tokens';
import { calendarRowBounds, chatRegions } from './index.js';

function AppMark({ kind }: { kind: 'chat' | 'calendar' | 'application' }) {
  if (kind === 'application') return <svg width="50" height="50" viewBox="0 0 50 50" aria-hidden="true"><rect width="50" height="50" rx="12" fill="#287eb6" /><rect x="10" y="12" width="30" height="26" rx="4" fill="none" stroke="white" strokeWidth="3" /><path d="M10 20H40M17 27H33M17 32H27" stroke="white" strokeWidth="3" /></svg>;
  return <svg width="50" height="50" viewBox="0 0 50 50" aria-hidden="true"><rect width="50" height="50" rx="12" fill={kind === 'chat' ? '#765de9' : '#287eb6'} />{kind === 'chat' ? <path d="M25 8L30 20L42 25L30 30L25 42L20 30L8 25L20 20Z" fill="white" /> : <><rect x="10" y="13" width="30" height="27" rx="5" fill="none" stroke="white" strokeWidth="3" /><path d="M10 22H40M18 8V17M32 8V17" stroke="white" strokeWidth="3" /><circle cx="25" cy="30" r="4" fill="white" /></>}</svg>;
}
export function AppPanel({ title, kind, accent, children }: { title: string; kind: 'chat' | 'calendar' | 'application'; accent: string; children: ReactNode }) {
  return <div style={{ width: uiMetrics.width, height: uiMetrics.height, borderRadius: 32, overflow: 'hidden', border: `3px solid ${accent}`, background: `linear-gradient(140deg, ${theme.panel}, #101b2c)`, boxSizing: 'border-box', boxShadow: '10px 14px 0 #050c1866, 0 24px 48px #0005', position: 'relative', color: theme.text, fontFamily: theme.fontFamily }}>
    <div style={{ height: 100, background: theme.panelTop, display: 'flex', alignItems: 'center', gap: 22, padding: '0 36px', borderBottom: `2px solid ${theme.border}`, boxSizing: 'border-box' }}>
      <span style={{ display: 'flex', gap: 10, marginRight: 8 }}>{[0, 1, 2].map((i) => <i key={i} style={{ width: 12, height: 12, borderRadius: '50%', background: '#8da1be' }} />)}</span>
      <AppMark kind={kind} /><strong style={{ fontSize: uiMetrics.titleFont }}>{title}</strong>
      <span style={{ marginLeft: 'auto', color: theme.muted, fontSize: 32 }}>{kind === 'calendar' ? 'DAY VIEW' : '•••'}</span>
    </div>
    {children}
  </div>;
}
export function ContentSurface({ title, body }: { title: string; body: string }) {
  return <AppPanel title={title} kind="application" accent={theme.request}><div style={{ position: 'absolute', left: 48, top: 156, width: 904, maxHeight: 440, fontSize: uiMetrics.bodyFont, lineHeight: 1.2, whiteSpace: 'pre-wrap' }}>{body}</div></AppPanel>;
}
export interface ChatSurfaceProps {
  title: string; question: string; answer: string; submitted: boolean; checking: boolean; answered: boolean;
  cursorVisible: boolean; clickPulse: number; resultLabel: string;
  checkingLabel?: string;
}
export function ChatSurface({ title, question, answer, submitted, checking, answered, cursorVisible, clickPulse, resultLabel, checkingLabel = 'Working on request' }: ChatSurfaceProps) {
  return <AppPanel title={title} kind="chat" accent={answered ? theme.success : theme.accent}>
    <div style={{ position: 'absolute', left: 48, top: 124, fontSize: 26, letterSpacing: 4, color: theme.muted }}>{submitted ? 'YOUR QUESTION' : 'ASK YOUR ASSISTANT'}</div>
    <div data-focus="question" style={{ position: 'absolute', left: chatRegions.question.x, top: chatRegions.question.y, width: chatRegions.question.width, height: chatRegions.question.height, boxSizing: 'border-box', padding: '22px 30px', borderRadius: 22, background: submitted ? '#51417d' : '#0b1425', border: `2px solid ${theme.accent}`, fontSize: uiMetrics.bodyFont, lineHeight: 1.13, whiteSpace: 'pre-wrap' }}>
      {question}{!submitted && cursorVisible ? <span style={{ color: theme.request }}>|</span> : null}
    </div>
    {!submitted ? <>
      <div style={{ position: 'absolute', left: 48, top: 406, fontSize: 34, color: theme.muted }}>A question becomes a connected action.</div>
      <div style={{ position: 'absolute', right: 48, bottom: 48, width: 94, height: 82, borderRadius: 22, background: '#7958ef', fontSize: 66, textAlign: 'center', lineHeight: '80px', boxShadow: `0 0 0 ${clickPulse * 22}px #b8a0ff44`, transform: `scale(${1 - clickPulse * 0.08})` }}>↑</div>
      {clickPulse > 0 ? <svg width="55" height="65" viewBox="0 0 55 65" style={{ position: 'absolute', right: 27, bottom: 17 }}><path d="M4 3L44 36L24 40L15 60Z" fill="white" stroke="#142237" strokeWidth="3" /></svg> : null}
    </> : <div style={{ position: 'absolute', left: 48, top: chatRegions.answer.y, width: 904 }}>
      {answered ? <><div data-focus="answer" style={{ fontSize: uiMetrics.bodyFont, lineHeight: 1.18, fontWeight: 700 }}>{answer}</div><div style={{ display: 'inline-block', marginTop: 22, padding: '12px 22px', border: `2px solid ${theme.success}`, borderRadius: 16, background: '#153e38', fontSize: 42, fontWeight: 700, color: theme.success }}>✓ {resultLabel}</div></> : <>
        <div style={{ fontSize: uiMetrics.bodyFont, fontWeight: 700, color: theme.text }}>{checking ? checkingLabel : 'Sending request'}</div>
        <div style={{ display: 'flex', gap: 16, marginTop: 24 }}>{[0, 1, 2].map((i) => <span key={i} style={{ width: 18, height: 18, borderRadius: '50%', background: theme.accent, opacity: cursorVisible || i === 1 ? 1 : 0.35 }} />)}</div>
      </>}
    </div>}
  </AppPanel>;
}
export interface CalendarRow { id: string; time: string; label: string; available: boolean }
export function CalendarDaySurface({ title, day, rows, selectedId, checked }: { title: string; day: string; rows: readonly CalendarRow[]; selectedId: string; checked: boolean }) {
  return <AppPanel title={title} kind="calendar" accent={checked && rows.find((r) => r.id === selectedId)?.available ? theme.success : theme.request}>
    <div style={{ position: 'absolute', left: 48, top: 126, fontSize: 68, fontWeight: 700 }}>{day}</div>
    <span style={{ position: 'absolute', right: 48, top: 146, fontSize: 32, color: theme.muted }}>YOUR SCHEDULE</span>
    {rows.map((row, index) => {
      const bounds = calendarRowBounds(index); const active = checked && row.id === selectedId;
      const highlight = row.available ? theme.success : theme.accent;
      return <div key={row.id} data-focus={row.id} style={{ position: 'absolute', left: bounds.x, top: bounds.y, width: bounds.width, height: bounds.height, display: 'flex', alignItems: 'center', gap: 20 }}>
        <strong style={{ fontSize: uiMetrics.rowFont, width: 178, flexShrink: 0, color: active ? highlight : theme.muted }}>{row.time}</strong>
        <div style={{ flex: 1, minWidth: 0, height: 100, borderRadius: 16, display: 'flex', alignItems: 'center', padding: '0 26px', boxSizing: 'border-box', border: `${active ? 4 : 2}px solid ${active ? highlight : theme.border}`, background: active ? row.available ? '#16453b' : '#34264c' : row.available ? '#1b2a40' : '#234268', color: active ? highlight : row.available ? theme.muted : theme.text, fontSize: uiMetrics.rowFont, fontWeight: active ? 700 : 400 }}>{active && row.available ? '✓ Free' : row.label}</div>
      </div>;
    })}
    <div style={{ position: 'absolute', bottom: 25, left: 48, fontSize: 28, color: theme.muted }}>{checked ? 'Availability returned to the assistant' : 'Read-only availability lookup'}</div>
  </AppPanel>;
}
