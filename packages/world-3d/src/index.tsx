import { neutralTheme as theme } from '@qf/tokens';
export function ServiceObject25D({ label, active, pulse }: { label: string; active: boolean; pulse: number }) {
  return <div style={{ width: 300, height: 360, position: 'relative', color: theme.text, fontFamily: theme.fontFamily }}>
    <svg width="300" height="300" viewBox="0 0 300 300" aria-label={label}>
      <ellipse cx="150" cy="266" rx="130" ry="24" fill="#0006" />
      {[2, 1, 0].map((i) => { const y = 74 + i * 56; return <g key={i}>
        <path d={`M28 ${y}L150 ${y - 49}L272 ${y}L150 ${y + 49}Z`} fill={i === 0 ? '#354968' : '#2c405e'} stroke="#8095b8" strokeWidth="2" />
        <path d={`M28 ${y}V${y + 34}L150 ${y + 83}V${y + 49}Z`} fill="#1d3049" stroke="#66809f" strokeWidth="2" />
        <path d={`M150 ${y + 49}L272 ${y}V${y + 34}L150 ${y + 83}Z`} fill="#29445c" stroke="#66809f" strokeWidth="2" />
        <circle cx="244" cy={y + 30} r="5" fill={active ? theme.success : '#718aa6'} opacity={active ? 0.6 + pulse * 0.4 : 1} />
        <path d={`M53 ${y + 26}L90 ${y + 41}`} stroke="#9aaccc" strokeWidth="4" />
      </g>; })}
      <path d="M94 74L150 51L206 74L150 97Z" fill={active ? theme.accent : '#7686b0'} opacity={0.7 + pulse * 0.3} />
      <path d="M115 74L150 60L185 74L150 88Z" fill={active ? theme.request : '#b1bdda'} />
    </svg>
    <div style={{ textAlign: 'center', fontSize: 40, fontWeight: 700, marginTop: -2 }}>{label}</div>
  </div>;
}
