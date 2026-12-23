// Lập mô hình khung không gian, tải trọng và giải bằng phương pháp độ cứng (kN, m)
import { BETONG, W0, DIAHINH } from './data.js';
const EPS = 1e-6, NS = 48;

export function taiTrong(inp) {
  // lớp: [tên, dày mm, gamma kN/m3 (hoặc kN/m2 nếu dày = 0), hệ số]
  const lop = a => { const r = a.map(([t, d, g, n]) => { const tc = d ? d / 1000 * g : g; return { t, d, g, n, tc, tt: tc * n }; });
    return { r, tc: r.reduce((s, x) => s + x.tc, 0), tt: r.reduce((s, x) => s + x.tt, 0) }; };
  const san = lop(inp.lopSan), mai = lop(inp.lopMai), bs = inp.hs / 1000 * 25;
  const tw = lop([[`Khối xây gạch dày ${inp.tuong}`, inp.tuong, 18, 1.1], ['Vữa trát hai mặt', 30, 18, 1.3]]);
  return { san, mai, bs, tw, gSan: { tc: san.tc + bs, tt: san.tt + bs * 1.1 }, gMai: { tc: mai.tc + bs, tt: mai.tt + bs * 1.1 } };
}

export function soDo(inp, sec) {
  const { L1, L2, hl } = inp, nb = inp.buoc, nf = inp.tang, W = L1 * nb;
  const y = { A: 0, B: L2, H: L2 + hl, C: 2 * L2 };
  const Hs = Array.from({ length: nf }, (_, i) => i ? inp.H2 : inp.H1 + inp.nen + inp.chon), Z = [0];
  Hs.forEach(h => Z.push(Z[Z.length - 1] + h));
  const nodes = [], key = new Map(), mem = [], idx = new Map();
  const N = (x, yy, f) => { const k = `${x.toFixed(3)}|${yy.toFixed(3)}|${f}`; if (!key.has(k)) { key.set(k, nodes.length); nodes.push({ x, y: yy, z: Z[f], f }); } return key.get(k); };
  const add = m => { const p = nodes[m.a], q = nodes[m.b], d = [q.x - p.x, q.y - p.y, q.z - p.z]; m.len = Math.hypot(...d);
    const ex = d.map(v => v / m.len), ez = m.t === 'C' ? [1, 0, 0] : [0, 0, 1];
    m.R = [ex, [ez[1] * ex[2] - ez[2] * ex[1], ez[2] * ex[0] - ez[0] * ex[2], ez[0] * ex[1] - ez[1] * ex[0]], ez];
    idx.set(`${m.tag}@${m.f}`, mem.length); mem.push(m); };
  const T = taiTrong(inp), hw = (f, s) => Math.max(0, inp.H2 - sec[s][1] / 1000);
  const tuong = (f, s, cua) => f === nf ? { tc: 0, tt: 0 } : { tc: T.tw.tc * hw(f, s) * cua, tt: T.tw.tt * hw(f, s) * cua };
  const dam = (x1, y1, x2, y2, f, s, w, tag) => add({ a: N(x1, y1, f), b: N(x2, y2, f), s, w, tag, f, t: 'D' });
  for (let f = 1; f <= nf; f++) {
    for (let i = 0; i <= nb; i++) { const x = i * L1, w = tuong(f, 'DN', i === 0 || i === nb ? inp.cua : 1);
      dam(x, y.A, x, y.B, f, 'DN', w, `AB${i + 1}`); dam(x, y.B, x, y.H, f, 'DN', w, `BH${i + 1}`); dam(x, y.H, x, y.C, f, 'DN', w, `HC${i + 1}`); }
    for (let i = 0; i < nb; i++) { const x = i * L1, m = x + L1 / 2, w = tuong(f, 'DD', inp.cua);
      for (const n of ['A', 'B']) { dam(x, y[n], m, y[n], f, 'DD', w, `${n}t${i + 1}`); dam(m, y[n], x + L1, y[n], f, 'DD', w, `${n}p${i + 1}`); }
      dam(x, y.C, x + L1, y.C, f, 'DD', w, `C${i + 1}`);
      dam(x, y.H, x + L1, y.H, f, 'DP', inp.tuongHl ? tuong(f, 'DP', inp.cua) : { tc: 0, tt: 0 }, `H${i + 1}`);
      dam(m, y.A, m, y.B, f, 'DP', { tc: 0, tt: 0 }, `P${i + 1}`); }
    for (let i = 0; i <= nb; i++) for (const n of ['A', 'B', 'C'])
      add({ a: N(i * L1, y[n], f - 1), b: N(i * L1, y[n], f), s: n === 'B' ? 'CB' : 'CA', tag: `cot${n}${i + 1}`, f, t: 'C', truc: n });
  }
  const pan = []; for (let i = 0; i < nb; i++) { const x = i * L1;
    pan.push({ x0: x, x1: x + L1 / 2, y0: 0, y1: L2, loai: 'p', n: 0 }, { x0: x + L1 / 2, x1: x + L1, y0: 0, y1: L2, loai: 'p', n: 0 },
      { x0: x, x1: x + L1, y0: L2, y1: y.H, loai: 'h', n: 1 }, { x0: x, x1: x + L1, y0: y.H, y1: y.C, loai: 'p', n: 1 }); }
  return { nodes, mem, idx, pan, y, Hs, Z, W, nb, nf, T, B: 2 * L2, id: (t, f) => idx.get(`${t}@${f}`) };
}

// bề rộng truyền tải (m) của các ô sàn kề điểm x trên dầm m; w(ô) là trọng số
export function truyen(sd, m, x, w) {
  const p = sd.nodes[m.a], X = p.x + m.R[0][0] * x, Y = p.y + m.R[0][1] * x, ax = Math.abs(m.R[0][0]) > 0.5; let q = 0;
  for (const o of sd.pan) {
    if (ax) { if ((Math.abs(Y - o.y0) < EPS || Math.abs(Y - o.y1) < EPS) && X > o.x0 && X < o.x1) q += w(o) * Math.min(X - o.x0, o.x1 - X, (o.y1 - o.y0) / 2); }
    else if ((Math.abs(X - o.x0) < EPS || Math.abs(X - o.x1) < EPS) && Y > o.y0 && Y < o.y1) q += w(o) * Math.min(Y - o.y0, o.y1 - Y, (o.x1 - o.x0) / 2);
  }
  return q;
}

export function phanTich(inp, sec) {
  const sd = soDo(inp, sec), { nodes, mem, nf } = sd, E = BETONG[inp.bt].Eb * 1000, G = 0.4 * E;
  // ---- bậc tự do: mỗi sàn 3 bậc chung (Ux, Uy, Rz – sàn cứng) + mỗi nút 3 bậc (Uz, Rx, Ry)
  let nd = 0; const mas = [null]; const xc = sd.W / 2, yc = sd.B / 2;
  for (let f = 1; f <= nf; f++) { mas.push([nd, nd + 1, nd + 2]); nd += 3; nodes.forEach(n => { if (n.f === f) { n.d = [nd, nd + 1, nd + 2]; nd += 3; } }); }
  const map = n => { if (!n.f) return [[], [], [], [], [], []]; const m = mas[n.f];
    return [[[m[0], 1], [m[2], -(n.y - yc)]], [[m[1], 1], [m[2], n.x - xc]], [[n.d[0], 1]], [[n.d[1], 1]], [[n.d[2], 1]], [[m[2], 1]]]; };
  const first = new Int32Array(nd).map((_, i) => i), trip = [];
  for (const m of mem) {
    const p = nodes[m.a], q = nodes[m.b], l = m.len, b = sec[m.s][0] / 1000, h = sec[m.s][1] / 1000, C = m.t === 'C';
    const A = b * h, big = b * h ** 3 / 12 * (!C && m.s !== 'DP' ? inp.kd : 1), sml = h * b ** 3 / 12, Iy = C ? sml : big, Iz = C ? big : sml;
    const s1 = Math.max(b, h), s2 = Math.min(b, h), J = (C ? 1 : inp.kx ?? 0.1) * s1 * s2 ** 3 * (1 / 3 - 0.21 * s2 / s1 * (1 - s2 ** 4 / 12 / s1 ** 4));
    const k = Array.from({ length: 12 }, () => new Float64Array(12)), S = (i, j, v) => { k[i][j] = v; k[j][i] = v; };
    const a = E * A / l, g = G * J / l; S(0, 0, a); S(6, 6, a); S(0, 6, -a); S(3, 3, g); S(9, 9, g); S(3, 9, -g);
    let c = E * Iz / l ** 3; S(1, 1, 12 * c); S(7, 7, 12 * c); S(1, 7, -12 * c); S(1, 5, 6 * c * l); S(1, 11, 6 * c * l); S(5, 7, -6 * c * l); S(7, 11, -6 * c * l); S(5, 5, 4 * c * l * l); S(11, 11, 4 * c * l * l); S(5, 11, 2 * c * l * l);
    c = E * Iy / l ** 3; S(2, 2, 12 * c); S(8, 8, 12 * c); S(2, 8, -12 * c); S(2, 4, -6 * c * l); S(2, 10, -6 * c * l); S(4, 8, 6 * c * l); S(8, 10, 6 * c * l); S(4, 4, 4 * c * l * l); S(10, 10, 4 * c * l * l); S(4, 10, 2 * c * l * l);
    m.k = k; const gm = [...map(p), ...map(q)];
    m.T = Array.from({ length: 12 }, (_, i) => { const r = new Map(), bl = Math.floor(i / 3), row = m.R[i % 3];
      for (let j = 0; j < 3; j++) if (row[j]) for (const [d, v] of gm[bl * 3 + j]) r.set(d, (r.get(d) || 0) + row[j] * v); return [...r]; });
    for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) if (k[i][j]) for (const [p1, v1] of m.T[i]) for (const [p2, v2] of m.T[j]) if (p2 <= p1) { trip.push(p1, p2, v1 * k[i][j] * v2); if (p2 < first[p1]) first[p1] = p2; }
  }
  const Lc = Array.from({ length: nd }, (_, i) => new Float64Array(i - first[i] + 1));
  for (let t = 0; t < trip.length; t += 3) Lc[trip[t]][trip[t + 1] - first[trip[t]]] += trip[t + 2];
  for (let i = 0; i < nd; i++) { const a = Lc[i], fi = first[i];
    for (let j = fi; j <= i; j++) { const b = Lc[j], fj = first[j]; let s = a[j - fi]; for (let q = Math.max(fi, fj); q < j; q++) s -= a[q - fi] * b[q - fj]; a[j - fi] = i === j ? Math.sqrt(s) : s / b[j - fj]; } }
  const giai = F => { const u = F.slice(); for (let i = 0; i < nd; i++) { const a = Lc[i], f = first[i]; let s = u[i]; for (let q = f; q < i; q++) s -= a[q - f] * u[q]; u[i] = s / a[i - f]; }
    for (let i = nd - 1; i >= 0; i--) { const a = Lc[i], f = first[i]; u[i] /= a[i - f]; for (let q = f; q < i; q++) u[q] -= a[q - f] * u[i]; } return u; };
  // ---- tải trọng
  const T = sd.T, tl = (m, hs) => (sec[m.s][1] / 1000 - (m.t === 'D' ? inp.hs / 1000 : 0)) * sec[m.s][0] / 1000 * 25 * hs;
  const gs = f => f === nf ? T.gMai : T.gSan, ps = (o, f) => (f === nf ? inp.pMai : o.loai === 'h' ? inp.pHl : inp.pPhong) * inp.gp;
  const q = { TT: (m, x) => truyen(sd, m, x, () => gs(m.f).tt) + m.w.tt + tl(m, 1.1),
    HT1: (m, x) => truyen(sd, m, x, o => (o.n + m.f) % 2 ? 0 : ps(o, m.f)), HT2: (m, x) => truyen(sd, m, x, o => (o.n + m.f) % 2 ? ps(o, m.f) : 0) };
  const kg = [0]; // khối lượng tham gia dao động (tấn): TT tiêu chuẩn + 0,5 HT tiêu chuẩn
  for (let f = 1; f <= nf; f++) { let w = sd.W * sd.B * gs(f).tc + 0.5 * sd.pan.reduce((s, o) => s + (o.x1 - o.x0) * (o.y1 - o.y0) * ps(o, f) / inp.gp, 0);
    for (const m of mem) { if (m.t === 'D' && m.f === f) w += (tl(m, 1) + m.w.tc) * m.len; if (m.t === 'C' && (m.f === f || m.f === f + 1)) w += tl(m, 1) * m.len / 2; } kg.push(w / 9.81); }
  const R = {}, tong = {};
  const chay = ten => { const F = new Float64Array(nd), f0 = []; let sum = 0;
    mem.forEach((m, i) => { const f = new Float64Array(12), l = m.len; f0.push(f);
      if (q[ten] && m.t === 'D') { (m.p ||= {})[ten] = new Float64Array(NS); for (let s = 0; s < NS; s++) { const x = (s + 0.5) * l / NS, r = x / l, p = q[ten](m, x) * l / NS; sum += p; m.p[ten][s] = p;
          f[2] -= p * (1 - 3 * r * r + 2 * r ** 3); f[8] -= p * (3 * r * r - 2 * r ** 3); f[4] += p * l * (r - 2 * r * r + r ** 3); f[10] += p * l * (r ** 3 - r * r); } }
      else if (ten === 'TT' && m.t === 'C') { const w = tl(m, 1.1) * l; sum += w; f[0] -= w / 2; f[6] -= w / 2; }
      m.T.forEach((r, a) => r.forEach(([g, v]) => { F[g] += v * f[a]; })); });
    if (ten === 'GX') gio.X.forEach((o, i) => { F[mas[i + 1][0]] += o.F; sum += o.F; });
    if (ten === 'GY') gio.Y.forEach((o, i) => { F[mas[i + 1][1]] += o.F; sum += o.F; });
    const u = giai(F); tong[ten] = sum;
    R[ten] = { u, r: mem.map((m, i) => { const ul = m.T.map(r => r.reduce((s, [g, v]) => s + v * u[g], 0)); return m.k.map((row, a) => { let s = -f0[i][a]; for (let b = 0; b < 12; b++) s += row[b] * ul[b]; return s; }); }) }; };
  // ---- chu kỳ dao động riêng từ ma trận độ mềm của các bậc sàn
  const dof = mas.slice(1).flat(), M = kg.slice(1).flatMap(m => [m, m, m * (sd.W ** 2 + sd.B ** 2) / 12]);
  const Fm = dof.map(g => { const F = new Float64Array(nd); F[g] = 1; const u = giai(F); return dof.map(h => u[h]); });
  const dang = [], dot = (a, b) => a.reduce((s, x, i) => s + x * b[i] * M[i], 0);
  for (let s = 0; s < 3; s++) { let v = dof.map((_, i) => Math.sin(i * 1.7 + s + 1)), lam = 0;
    for (let it = 0; it < 4000; it++) { for (const w of dang) { const c = dot(v, w.v); v = v.map((x, i) => x - c * w.v[i]); }
      const nv = Fm.map(r => r.reduce((a, x, i) => a + x * M[i] * v[i], 0)), n = Math.sqrt(dot(nv, nv)), l2 = n / Math.sqrt(dot(v, v)); v = nv.map(x => x / n); if (Math.abs(l2 - lam) < 1e-10 * l2 && it > 30) { lam = l2; break; } lam = l2; }
    const e = v.slice(-3), px = Math.abs(e[0]), py = Math.abs(e[1]), pr = Math.abs(e[2]) * sd.W / 2; dang.push({ v, T: 2 * Math.PI * Math.sqrt(lam), ph: px > py && px > pr ? 'X' : py > pr ? 'Y' : 'xoắn' }); }
  const gio = tinhGio(inp, sd, dang);
  ['TT', 'HT1', 'HT2', 'GX', 'GY'].forEach(chay);
  R.HT = { u: R.HT1.u.map((v, i) => v + R.HT2.u[i]), r: R.HT1.r.map((r, i) => r.map((v, j) => v + R.HT2.r[i][j])) }; tong.HT = tong.HT1 + tong.HT2;
  mem.forEach(m => { if (m.p) m.p.HT = m.p.HT1.map((v, i) => v + m.p.HT2[i]); });
  return { inp, sec, sd, R, tong, gio, dang, kg, nd, mas, map, toHop: toHop() };
}

export function tinhGio(inp, sd, dang) {
  const dh = DIAHINH[inp.dh], W3 = 0.852 * W0[inp.vung], h = inp.nen + inp.H1 + inp.H2 * (inp.tang - 1);
  const z = Array.from({ length: inp.tang }, (_, i) => inp.nen + inp.H1 + i * inp.H2);
  const out = { h, W3, z };
  for (const ph of ['X', 'Y']) {
    const b = ph === 'X' ? sd.B : sd.W, d = ph === 'X' ? sd.W : sd.B, T1 = Math.max(...dang.filter(o => o.ph === ph).map(o => o.T), 0) || dang[0].T;
    const Gf = T1 <= 1 ? 0.85 : 0.85 + h / 2840, hd = h / d;
    const nt = (x, pts) => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) return pts[i - 1][1] + (x - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]) * (pts[i][1] - pts[i - 1][1]); return pts[pts.length - 1][1]; };
    const cD = nt(hd, [[0.25, 0.7], [1, 0.8], [5, 0.8]]), cE = nt(hd, [[0.25, -0.3], [1, -0.5], [5, -0.7]]);
    out[ph] = z.map((zi, i) => { const ze0 = h <= b ? h : h <= 2 * b ? (zi > b ? h : b) : zi >= h - b ? h : zi > b ? zi : b, ze = Math.max(ze0, dh.zmin);
      const k = Math.min(2.01 * (ze / dh.zg) ** (2 / dh.a), dh.kmax), hq = (i ? inp.H2 / 2 : zi / 2) + (i < inp.tang - 1 ? inp.H2 / 2 : 0);
      const w0 = 2.1 * W3 * k * Gf, qD = w0 * cD * hq, qE = w0 * cE * hq; return { z: zi, ze, k, hq, w0, qD, qE, F: (qD - qE) * b }; });
    Object.assign(out[ph], { b, d, T1, Gf, cD, cE, hd });
  }
  return out;
}

export function toHop() {
  const c = [], g = [['GX', 1], ['GX', -1], ['GY', 1], ['GY', -1]], h = ['HT', 'HT1', 'HT2'];
  const dau = s => s > 0 ? '+' : '−', add = (n, o) => c.push({ ten: `TH${c.length + 1}`, mo: n, hs: o });
  h.forEach(x => add(`TT + ${x}`, { TT: 1, [x]: 1 }));
  g.forEach(([n, s]) => add(`TT ${dau(s)} ${n}`, { TT: 1, [n]: s }));
  h.forEach(x => g.forEach(([n, s]) => add(`TT + ${x} ${dau(s)} 0,9${n}`, { TT: 1, [x]: 1, [n]: 0.9 * s })));
  h.forEach(x => g.forEach(([n, s]) => add(`TT + 0,9${x} ${dau(s)} ${n}`, { TT: 1, [x]: 0.9, [n]: s })));
  return c;
}
export const ghep = (hs, fn) => { let s = 0; for (const k in hs) s += hs[k] * fn(k); return s; };

// M (dương: căng thớ dưới) và Q tại x trên một thanh dầm, một trường hợp tải
export function mqDam(kq, i, tr, x) {
  const m = kq.sd.mem[i], r = kq.R[tr].r[i], p = m.p[tr]; let M = r[4] + r[2] * x, Q = r[2];
  if (p) { const dx = m.len / NS; for (let s = 0; s < NS; s++) { const a = s * dx, b = a + dx; if (x <= a) break; const t = Math.min(x, b) - a, pp = p[s] * t / dx; M -= pp * (x - a - t / 2); Q -= pp; } }
  return [M, Q];
}
// Đường nội lực của dầm khung trục k, sàn f theo tọa độ y từ A đến C
export function dayDam(kq, k, f, n = 24) {
  const { sd } = kq, out = [];
  for (const [t, y0] of [['AB', 0], ['BH', sd.y.B], ['HC', sd.y.H]]) { const i = sd.id(t + k, f), l = sd.mem[i].len, nn = t === 'BH' ? 10 : n;
    for (let s = 0; s <= nn; s++) out.push({ y: y0 + l * s / nn, i, x: l * s / nn, t }); }
  out.forEach(o => { o.v = {}; for (const tr of ['TT', 'HT', 'HT1', 'HT2', 'GX', 'GY']) o.v[tr] = mqDam(kq, o.i, tr, o.x);
    let a = [1e9, -1e9, 1e9, -1e9]; const th = [0, 0, 0, 0];
    kq.toHop.forEach((c, j) => { const M = ghep(c.hs, t => o.v[t][0]), Q = ghep(c.hs, t => o.v[t][1]); if (M < a[0]) { a[0] = M; th[0] = j; } if (M > a[1]) { a[1] = M; th[1] = j; } if (Q < a[2]) { a[2] = Q; th[2] = j; } if (Q > a[3]) { a[3] = Q; th[3] = j; } });
    [o.Mmin, o.Mmax, o.Qmin, o.Qmax] = a; o.th = th; });
  return out;
}
// Nội lực cột: N nén dương; My trong mặt phẳng khung ngang, Mx theo phương dọc nhà
export function nlCot(kq, i, tr) { const r = kq.R[tr].r[i];
  return { chan: { N: r[0], My: -r[5], Mx: -r[4], Qy: r[1], Qx: r[2] }, dinh: { N: -r[6], My: r[11], Mx: r[10], Qy: r[1], Qx: r[2] } }; }
export function nlCotTH(kq, i) { const e = {}; for (const t of ['TT', 'HT', 'HT1', 'HT2', 'GX', 'GY']) e[t] = nlCot(kq, i, t);
  return kq.toHop.flatMap((c, j) => ['chan', 'dinh'].map(v => { const o = { th: j, vt: v }; for (const q of ['N', 'My', 'Mx', 'Qy', 'Qx']) o[q] = ghep(c.hs, t => e[t][v][q]); return o; })); }

// ---------- NỘI LỰC KHÔNG GIAN ----------
export const TRH = ['TT', 'HT', 'HT1', 'HT2', 'GX', 'GY'];
export const NL6 = ['N', 'Q1', 'M1', 'Q2', 'M2', 'T'];
// Sáu thành phần tại x. N: kéo dương. Dầm: 1 = mặt phẳng đứng, 2 = mặt phẳng ngang. Cột: 1 = phương ngang nhà (Y), 2 = phương dọc nhà (X)
export function nl6(kq, i, tr, x) { const m = kq.sd.mem[i], r = kq.R[tr].r[i];
  if (m.t === 'D') { const [M, Q] = mqDam(kq, i, tr, x); return [-r[0], Q, M, r[1], -r[5] + r[1] * x, -r[3]]; }
  return [-(r[0] + (-r[6] - r[0]) * x / m.len), r[1], -r[5] + r[1] * x, r[2], -(r[4] + r[2] * x), -r[3]]; }
export function nl6Bao(kq, i, x) { const e = {}; for (const t of TRH) e[t] = nl6(kq, i, t, x); const o = { min: Array(6).fill(1e9), max: Array(6).fill(-1e9), thMin: [], thMax: [] };
  kq.toHop.forEach((c, j) => { for (let q = 0; q < 6; q++) { let s = 0; for (const k in c.hs) s += c.hs[k] * e[k][q]; if (s < o.min[q]) { o.min[q] = s; o.thMin[q] = j; } if (s > o.max[q]) { o.max[q] = s; o.thMax[q] = j; } } }); return o; }
export const nl6TH = (kq, i, c, x) => { const o = Array(6).fill(0); for (const k in c.hs) nl6(kq, i, k, x).forEach((v, q) => { o[q] += c.hs[k] * v; }); return o; };
// Tên thanh: loại, sàn hoặc tầng, vị trí theo trục
export function tenThanh(kq, i) { const m = kq.sd.mem[i], nf = kq.sd.nf, sn = m.f === nf ? 'mái' : `T${m.f + 1}`, g = m.tag.match(/^([A-Za-z]+?)(\d+)$/), n = +g[2];
  if (m.t === 'C') return { ma: `C${m.truc}${n}-T${m.f}`, mo: `Cột ${m.truc}${n}, tầng ${m.f}`, loai: 'C' };
  const M = { AB: ['DN', `trục ${n}, nhịp A–B`, `${n}AB`], BH: ['DN', `trục ${n}, B–hành lang`, `${n}BH`], HC: ['DN', `trục ${n}, hành lang–C`, `${n}HC`], At: ['DD', `trục A, nửa đầu ${n}–${n + 1}`, `A${n}a`], Ap: ['DD', `trục A, nửa cuối ${n}–${n + 1}`, `A${n}b`], Bt: ['DD', `trục B, nửa đầu ${n}–${n + 1}`, `B${n}a`], Bp: ['DD', `trục B, nửa cuối ${n}–${n + 1}`, `B${n}b`], C: ['DD', `trục C, ${n}–${n + 1}`, `C${n}`], H: ['DP', `hành lang, ${n}–${n + 1}`, `H${n}`], P: ['DP', `giữa ô ${n}–${n + 1}, A–B`, `P${n}`] }[g[1]];
  return { ma: `${M[0]}-${M[2]}-${sn}`, mo: `${{ DN: 'Dầm ngang', DD: 'Dầm dọc', DP: 'Dầm phụ' }[M[0]]} ${M[1]}, sàn ${m.f === nf ? 'mái' : 'tầng ' + (m.f + 1)}`, loai: M[0] }; }
