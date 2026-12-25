type B = [x: number, y: number, w: number, h: number, t: string, s: string, c?: "dark" | "road" | "keep" | "route"];
const C = { dark: ["#17212b", "#fff"], road: ["#ffc629", "#17212b"], keep: ["#0a6b43", "#fff"], route: ["#e3edfb", "#17212b"], none: ["#fff", "#17212b"] };
/** Portrait diagrams, so the words stay readable at phone width. */
export function Diagram({ id, h, label, boxes, lines, title }: { title?: string; id: string; h: number; label: string; boxes: B[]; lines: [string, boolean?][] }) {
  return <svg viewBox={`0 0 400 ${h}`} role="img" aria-label={label} className="mx-auto w-full max-w-lg"><defs><marker id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0l10 5-10 5z" fill="#4a5a67" /></marker></defs>
    {lines.map(([d, dash]) => <path key={d} d={d} fill="none" stroke="#4a5a67" strokeWidth="2.2" strokeDasharray={dash ? "6 5" : undefined} markerEnd={`url(#${id})`} />)}
    {boxes.map(([x, y, w, hh, t, s, c]) => { const [bg, fg] = C[c ?? "none"]; return <g key={t + x + y}><rect x={x} y={y} width={w} height={hh} rx="7" fill={bg} stroke="#17212b" strokeWidth="2" /><text x={x + w / 2} y={y + (s ? hh / 2 - 4 : hh / 2 + 5)} textAnchor="middle" fontSize="15" fontWeight="700" fill={fg}>{t}</text>{s && <text x={x + w / 2} y={y + hh / 2 + 14} textAnchor="middle" fontSize="12.5" fill={fg}>{s}</text>}</g>; })}{title && <text x="26" y="32" fontSize="14" fontWeight="700" fill="#17212b">{title}</text>}</svg>;
}
