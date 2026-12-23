// Tờ vẽ dùng chung: mọi nét vẽ lưu một lần, xuất được ra SVG (xem, in) và DXF (AutoCAD)
export const LOP = { // màu SVG, nét (mm), màu ACI, kiểu nét đứt
  BT: ['#1c2a33', 0.35, 7], BTM: ['#7c8a90', 0.18, 8], KHUAT: ['#4d5d66', 0.18, 8, '2 1'], THEP: ['#b3261e', 0.4, 1], DAI: ['#b3261e', 0.13, 1], TRUC: ['#8a6d1f', 0.13, 30, '6 1.2 1.2 1.2'],
  DIM: ['#44606e', 0.13, 4], CHU: ['#1c2a33', 0.18, 7], KHUNG: ['#1c2a33', 0.5, 7], TAI: ['#1f4e8c', 0.2, 5], TAI2: ['#2f7d5b', 0.2, 3], NEN: ['#dfe6e6', 0, 9], TAIM: ['#1f4e8c', 0.1, 5], TAI2M: ['#2f7d5b', 0.1, 3], M: ['#b3261e', 0.25, 1], Q: ['#1f4e8c', 0.25, 5], N: ['#2f7d5b', 0.25, 3] };
const n = v => Math.round(v * 1000) / 1000, esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export class Sheet {
  constructor(W, H) { this.W = W; this.H = H; this.it = []; this.cl = null; }
  clip(r) { this.cl = r; }
  line(x1, y1, x2, y2, l = 'BT') { if (this.cl) { const c = this.cl, dx = x2 - x1, dy = y2 - y1; let a = 0, b = 1; for (const [p, q] of [[-dx, x1 - c[0]], [dx, c[2] - x1], [-dy, y1 - c[1]], [dy, c[3] - y1]]) { if (Math.abs(p) < 1e-9) { if (q < 0) return; } else { const t = q / p; if (p < 0) a = Math.max(a, t); else b = Math.min(b, t); } } if (a > b) return;[x1, y1, x2, y2] = [x1 + a * dx, y1 + a * dy, x1 + b * dx, y1 + b * dy]; } this.it.push({ k: 'l', l, p: [x1, y1, x2, y2] }); }
  poly(p, l = 'BT', dong = false, to = null, mo = 1) { if (this.cl) { for (let i = 1; i < p.length; i++) this.line(...p[i - 1], ...p[i], l); if (dong) this.line(...p.at(-1), ...p[0], l); return; } this.it.push({ k: 'p', l, p, dong, to, mo }); }
  rect(x, y, w, h, l = 'BT', to = null, mo = 1) { this.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], l, true, to, mo); }
  circ(x, y, r, l = 'BT', dac = false) { if (this.cl && (x < this.cl[0] || x > this.cl[2] || y < this.cl[1] || y > this.cl[3])) return; this.it.push({ k: 'c', l, x, y, r, dac }); }
  text(x, y, s, h = 2.5, o = {}) { this.it.push({ k: 't', l: o.l || 'CHU', x, y, s: String(s), h, a: o.a || 'start', r: o.r || 0, b: o.b, i: o.i }); }
  dim(x1, y1, x2, y2, s, o = {}) { // kích thước ngang hoặc đứng
    const h = o.h || 2, t = 0.9; this.line(x1, y1, x2, y2, 'DIM'); for (const [x, y] of [[x1, y1], [x2, y2]]) this.line(x - t, y - t, x + t, y + t, 'DIM');
    const d = Math.abs(x1 - x2) < 1e-6; this.text(d ? x1 - 0.8 : (x1 + x2) / 2, d ? (y1 + y2) / 2 : y1 + 0.8, s, h, { a: 'middle', r: d ? 90 : 0, l: 'DIM' }); }
  truc(x, y, s, r = 3.6) { this.circ(x, y, r, 'TRUC'); this.text(x, y - r * 0.38, s, r * 1.05, { a: 'middle', b: 1 }); }
  so(x, y, s, r = 2) { this.circ(x, y, r, 'THEP'); this.text(x, y - r * 0.4, s, r * 1.1, { a: 'middle' }); }
  svg(o = {}) { const H = this.H, d = v => LOP[v]; let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n(this.W)} ${n(H)}" ${o.mm ? `width="${this.W}mm" height="${H}mm"` : ''} class="${o.cls || 've'}" role="img" aria-label="${esc(o.ten || 'Bản vẽ')}" font-family="Barlow Semi Condensed, Arial Narrow, Arial, sans-serif">`;
    if (o.nen) s += `<rect width="${this.W}" height="${H}" fill="#fff"/>`;
    const g = {}; for (const i of this.it) (g[i.l] ||= []).push(i); const thuTu = ['NEN', ...Object.keys(LOP).filter(x => x !== 'NEN' && x !== 'CHU'), 'CHU'];
    for (const l of thuTu) { if (!g[l]) continue; const [c, w, , ds] = d(l); s += `<g stroke="${c}" stroke-width="${w}" fill="none"${ds ? ` stroke-dasharray="${ds}"` : ''} stroke-linecap="round" stroke-linejoin="round">`; let L = '';
      for (const i of g[l]) if (i.k === 'l') L += `M${n(i.p[0])} ${n(H - i.p[1])}L${n(i.p[2])} ${n(H - i.p[3])}`;
      for (const i of g[l]) if (i.k === 'p') s += `<path d="M${i.p.map(p => `${n(p[0])} ${n(H - p[1])}`).join('L')}${i.dong ? 'Z' : ''}"${i.to ? ` fill="${i.to}" fill-opacity="${i.mo}"` : ''}/>`;
      if (L) s += `<path d="${L}"/>`;
      for (const i of g[l]) { if (i.k === 'c') s += `<circle cx="${n(i.x)}" cy="${n(H - i.y)}" r="${n(i.r)}"${i.dac ? ` fill="${c}"` : ' stroke-dasharray="none"'}/>`; if (i.k === 't') s += `<text x="${n(i.x)}" y="${n(H - i.y)}" font-size="${n(i.h * 1.35)}" text-anchor="${i.a}" fill="${c}" stroke="#fff" stroke-width="${n(i.h * 0.22)}" paint-order="stroke" stroke-dasharray="none"${i.b ? ' font-weight="600"' : ''}${i.i ? ' font-style="italic"' : ''}${i.r ? ` transform="rotate(${-i.r} ${n(i.x)} ${n(H - i.y)})"` : ''}>${esc(i.s)}</text>`; }
      s += '</g>'; }
    return s + '</svg>'; }
  dxf() { const o = [], a = (...x) => o.push(...x), u = s => s.replace(/Ø/g, '%%c').replace(/[^\x20-\x7e]/g, c => '\\U+' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0'));
    a(0, 'SECTION', 2, 'HEADER', 9, '$ACADVER', 1, 'AC1009', 9, '$INSUNITS', 70, 4, 9, '$EXTMIN', 10, 0, 20, 0, 9, '$EXTMAX', 10, this.W, 20, this.H, 0, 'ENDSEC');
    a(0, 'SECTION', 2, 'TABLES', 0, 'TABLE', 2, 'LTYPE', 70, 3, 0, 'LTYPE', 2, 'CONTINUOUS', 70, 0, 3, 'Solid', 72, 65, 73, 0, 40, 0, 0, 'LTYPE', 2, 'KHUAT', 70, 0, 3, 'Dashed', 72, 65, 73, 2, 40, 3, 49, 2, 49, -1, 0, 'LTYPE', 2, 'TRUC', 70, 0, 3, 'Center', 72, 65, 73, 4, 40, 9.6, 49, 6, 49, -1.2, 49, 1.2, 49, -1.2, 0, 'ENDTAB');
    a(0, 'TABLE', 2, 'LAYER', 70, Object.keys(LOP).length); for (const [k, v] of Object.entries(LOP)) a(0, 'LAYER', 2, k, 70, 0, 62, v[2], 6, k === 'KHUAT' ? 'KHUAT' : k === 'TRUC' ? 'TRUC' : 'CONTINUOUS'); a(0, 'ENDTAB');
    a(0, 'TABLE', 2, 'STYLE', 70, 1, 0, 'STYLE', 2, 'CHU', 70, 0, 40, 0, 41, 0.8, 50, 0, 71, 0, 42, 2.5, 3, 'arial.ttf', 4, '', 0, 'ENDTAB', 0, 'ENDSEC', 0, 'SECTION', 2, 'BLOCKS', 0, 'ENDSEC', 0, 'SECTION', 2, 'ENTITIES');
    for (const i of this.it) { if (i.k === 'l') a(0, 'LINE', 8, i.l, 10, n(i.p[0]), 20, n(i.p[1]), 30, 0, 11, n(i.p[2]), 21, n(i.p[3]), 31, 0);
      else if (i.k === 'p') { a(0, 'POLYLINE', 8, i.l, 66, 1, 10, 0, 20, 0, 30, 0, 70, i.dong ? 1 : 0); for (const p of i.p) a(0, 'VERTEX', 8, i.l, 10, n(p[0]), 20, n(p[1]), 30, 0); a(0, 'SEQEND', 8, i.l); }
      else if (i.k === 'c') { a(0, 'CIRCLE', 8, i.l, 10, n(i.x), 20, n(i.y), 30, 0, 40, n(i.r)); if (i.dac) { const r = i.r * 0.7; a(0, 'SOLID', 8, i.l, 10, n(i.x - r), 20, n(i.y - r), 30, 0, 11, n(i.x + r), 21, n(i.y - r), 31, 0, 12, n(i.x - r), 22, n(i.y + r), 32, 0, 13, n(i.x + r), 23, n(i.y + r), 33, 0); } }
      else if (i.k === 't') { const h = { start: 0, middle: 1, end: 2 }[i.a]; a(0, 'TEXT', 8, i.l, 10, n(i.x), 20, n(i.y), 30, 0, 40, n(i.h), 1, u(i.s), 50, i.r, 7, 'CHU'); if (h) a(72, h, 11, n(i.x), 21, n(i.y), 31, 0); } }
    a(0, 'ENDSEC', 0, 'EOF'); return o.join('\r\n') + '\r\n'; }
}
