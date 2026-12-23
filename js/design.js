// Thiết kế cốt thép dầm, cột theo TCVN 5574:2018 (N, mm)
import { BETONG, THEP, THEPDAI, ES, DK, fA } from './data.js';
import { dayDam, nlCotTH, phanTich, nl6, ghep, TRH } from './engine.js';
import { tkTuyenAll } from './tuyen.js';

export function vatLieu(inp) {
  const b = BETONG[inp.bt], s = THEP[inp.thep], esel = s.Rs / ES, xiR = 0.8 / (1 + esel / 0.0035);
  return { Rb: b.Rb * inp.gb, Rbt: b.Rbt * inp.gb, Eb: b.Eb, ...s, Rsw: THEPDAI[inp.dai].Rsw, esel, xiR, aR: xiR * (1 - xiR / 2) };
}
const tron = (x, n) => Math.ceil(x / n - 1e-9) * n;
// ---------- UỐN ----------
export function uon(M, b, h, a, vl, bf = b, hf = 0) { // M (kNm) > 0
  const h0 = h - a, Mf = hf ? vl.Rb * bf * hf * (h0 - hf / 2) / 1e6 : Infinity, m = Math.max(M, 0) * 1e6, o = { M, b, h, a, h0, bf, hf, Mf };
  if (m / 1e6 <= Mf) { o.am = m / (vl.Rb * bf * h0 * h0); o.xi = o.am < 0.5 ? 1 - Math.sqrt(1 - 2 * o.am) : NaN; o.As = o.xi * vl.Rb * bf * h0 / vl.Rs; }
  else { const mc = vl.Rb * (bf - b) * hf * (h0 - hf / 2); o.quacanh = true; o.am = (m - mc) / (vl.Rb * b * h0 * h0); o.xi = o.am < 0.5 ? 1 - Math.sqrt(1 - 2 * o.am) : NaN; o.As = (o.xi * vl.Rb * b * h0 + vl.Rb * (bf - b) * hf) / vl.Rs; }
  o.ok = o.am <= vl.aR; o.Asmin = 0.001 * b * h0; o.Asyc = Math.max(Number.isFinite(o.As) ? o.As : 1e9, o.Asmin); if (!o.ok) o.Asyc = 1e9; return o;
}
export function khaNangUon(As, b, h, a, vl, bf = b, hf = 0) {
  const h0 = h - a; let x = vl.Rs * As / (vl.Rb * bf), M;
  if (!hf || x <= hf) { x = Math.min(x, vl.xiR * h0); M = vl.Rb * bf * x * (h0 - x / 2); }
  else { x = Math.min((vl.Rs * As - vl.Rb * (bf - b) * hf) / (vl.Rb * b), vl.xiR * h0); M = vl.Rb * b * x * (h0 - x / 2) + vl.Rb * (bf - b) * hf * (h0 - hf / 2); }
  return { h0, x, xi: x / h0, M: M / 1e6 };
}
// Xếp thanh vào lớp; trả về số lớp và a (trọng tâm thép tới mép)
function xepLop(ds, b, c, dd, tren) { const w = b - 2 * (c + dd), lop = [[]]; const kho = d => Math.max(d, tren ? 30 : 25);
  for (const d of ds) { let L = lop[lop.length - 1]; const s = L.reduce((t, e) => t + e, 0) + d, g = L.length * kho(Math.max(d, ...L)); if (L.length && s + g > w) { L = []; lop.push(L); } L.push(d); }
  if (lop.length > 1 && lop[lop.length - 1].length === 1 && lop[lop.length - 2].length > 3) lop[lop.length - 1].push(lop[lop.length - 2].pop());
  let y = c + dd, S = 0, A = 0; for (const L of lop) { const dm = Math.max(...L); for (const d of L) { S += fA(d) * (y + d / 2); A += fA(d); } y += dm + Math.max(25, dm); }
  return { lop, a: S / A, As: A }; }
const DKD = [16, 18, 20, 22, 25];
export const gop = g => { const o = []; for (const [n, d] of g) if (n) { const e = o.find(x => x[1] === d); if (e) e[0] += n; else o.push([n, d]); } return o; };
export const ten = g => gop(g).map(([n, d]) => `${n}Ø${d}`).join(' + ');
const dt = g => g.reduce((s, [n, d]) => s + n * fA(d), 0);
const bung = g => g.flatMap(([n, d]) => Array(n).fill(d));

// ---------- CẮT ----------
export function khaNangCat(dd, s, b, h0, vl, nh = 2) { // kN, công thức 0,75·qsw·C
  const Asw = nh * fA(dd), qsw = vl.Rsw * Asw / s, K = 1.5 * vl.Rbt * b * h0 * h0, t0 = vl.Rbt * b * h0;
  const du = qsw >= 0.25 * vl.Rbt * b, C0 = du ? Math.sqrt(K / (0.75 * qsw)) : 2 * h0, C = Math.min(Math.max(C0, h0), 2 * h0);
  const Qb = Math.min(Math.max(K / C, 0.5 * t0), 2.5 * t0), Qsw = du ? 0.75 * qsw * C : 0;
  return { Asw, qsw, C0, C, Qb: Qb / 1e3, Qsw: Qsw / 1e3, Q: (Qb + Qsw) / 1e3, du, qmin: 0.25 * vl.Rbt * b, s, dd };
}
const BUOC = [300, 250, 200, 150, 120, 100, 80];
function chonDai(Q, b, h0, h, vl, dau) { // chọn Ø8 hoặc Ø10 và bước
  const t0 = vl.Rbt * b * h0 / 1e3, canTinh = Q > 0.5 * t0, sct = canTinh ? Math.min(0.5 * h0, 300) : Math.min(0.75 * h0, 500), smax = Q > 0 ? vl.Rbt * b * h0 * h0 / (Q * 1e3) : 1e9;
  const gh = Math.min(sct, smax, dau ? 200 : 300);
  for (const dd of [8, 10]) for (const s of BUOC) if (s <= gh && s >= (dd === 8 ? 100 : 80)) { const k = khaNangCat(dd, s, b, h0, vl); if (k.Q >= Q) return { ...k, sct, smax, canTinh, ok: true }; }
  return { ...khaNangCat(10, 80, b, h0, vl), sct, smax, canTinh, ok: false };
}
export function neo(d, vl, a = 1) { return Math.max(tron(a * vl.Rs * d / (4 * 2.5 * vl.Rbt), 10), 15 * d, 200); }

// Chọn thép dọc: 2Ød1 chạy suốt + thanh tăng cường tại từng tiết diện; lấy phương án ít thép nhất
export function boChon(b, h, c, vl) {
  const thu = (M, d1, bf0, hf0, tren) => { let best = null; const vs = [[0, 0]]; for (const d of DKD) if (d <= d1 && d >= d1 - 5) for (let n = 1; n <= 4; n++) vs.push([n, d]);
    for (const v of vs) { const g = v[0] ? [[2, d1], v] : [[2, d1]], x = xepLop(bung(g), b, c, 10, tren), u = uon(M, b, h, x.a, vl, bf0, hf0); if (x.lop.length > 2 || x.As < u.Asyc) continue; const r = { g, ...x, tt: u, kn: khaNangUon(x.As, b, h, x.a, vl, bf0, hf0) }; if (r.kn.M < M) continue; if (!best || r.As < best.As - 1) best = r; } return best; };
  const nhom = (ds, tren) => { let best = null; for (const d1 of DKD) { const r = ds.map(([M, bf0, hf0]) => thu(M, d1, bf0, hf0, tren)); if (r.some(x => !x)) continue; const cp = r.reduce((s, x) => s + x.As, 0) + ds.length * fA(d1) * 0.5; if (!best || cp < best.cp) best = { cp, r, d1 }; } return best; };
  return { thu, nhom };
}
export function chonDaiNhip(Q, lonHon, Ln, b, h, h0, vl) { // đai gần gối, đai giữa nhịp và chiều dài đoạn gần gối
  const g = chonDai(Q, b, h0, h, vl, true); let a1 = tron(Ln / 4, 50); const gm = [300, 250, 200, 150].map(s => khaNangCat(g.dd, s, b, h0, vl)).filter(k => k.s <= Math.min(0.5 * h0, 300) && k.s >= g.s); let giua = gm.find(k => k.Q >= lonHon(a1));
  if (!giua) giua = gm.length ? gm[gm.length - 1] : g; while (lonHon(a1) > giua.Q && a1 < Ln / 2) a1 += 50; if (a1 > Ln * 0.42) giua = g;
  return { Q, Qnc: 0.3 * vl.Rb * b * h0 / 1e3, goi: g, giua, Qg: lonHon(a1), a1, Ln, h0 }; }

// ---------- DẦM KHUNG ----------
export function tkDam(kq, k, f, vl) {
  const { inp, sec, sd } = kq, [b, h] = sec.DN, c = inp.cd, dy = dayDam(kq, k, f), hA = sec.CA[1], hB = sec.CB[1], hf = inp.hs;
  const L = inp.L2 * 1000, bien = k === 1 || k === inp.buoc + 1, S = Math.min(6 * hf, L / 6, (inp.L1 * 1000 / 2 - b) / 2), bf = b + (bien ? 1 : 2) * S;
  const mep = { A: hA / 2000, Bt: inp.L2 - hB / 2000, Bp: inp.L2 + hB / 2000, C: 2 * inp.L2 - hA / 2000 };
  const tai = (y, key, tr) => { const s = dy.filter(o => tr ? tr.includes(o.t) : true); for (let i = 1; i < s.length; i++) if (y <= s[i].y + 1e-9 && s[i].y > s[i - 1].y) { const t = (y - s[i - 1].y) / (s[i].y - s[i - 1].y), o = t < 0.5 ? s[i - 1] : s[i]; return [s[i - 1][key] + t * (s[i][key] - s[i - 1][key]), o]; } return [s[s.length - 1][key], s[s.length - 1]]; };
  const BC = ['BH', 'HC'], AB = ['AB'], gia = (y, tr) => { const [M, o] = tai(y, 'Mmin', tr); return { M: Math.max(0, -M), th: kq.toHop[o.th[0]] }; };
  const goi = { A: gia(mep.A, AB), Bt: gia(mep.Bt, AB), Bp: gia(mep.Bp, BC), C: gia(mep.C, BC) };
  const nhip = tr => { const [y0, y1] = tr === AB ? [mep.A, mep.Bt] : [mep.Bp, mep.C]; let m = { M: 0 }; for (const o of dy) if (tr.includes(o.t) && o.y >= y0 && o.y <= y1 && o.Mmax > m.M) m = { M: o.Mmax, y: o.y, th: kq.toHop[o.th[1]] }; return m; };
  const nh = { AB: nhip(AB), BC: nhip(BC) }, B = goi.Bt.M > goi.Bp.M ? goi.Bt : goi.Bp;
  const { nhom } = boChon(b, h, c, vl);
  const loi = [], nT = nhom([[goi.A.M], [B.M], [goi.C.M]], true), nD = nhom([[nh.AB.M, bf, hf], [nh.BC.M, bf, hf]], false);
  if (!nT || !nD) loi.push({ s: 'DN', kieu: 'uon', mo: `Dầm khung sàn ${f === inp.tang ? "mái" : "tầng " + (f + 1)}: tiết diện ${b}×${h} không đủ chịu uốn` });
  let Tm = 0; for (const t of ['AB', 'BH', 'HC']) { const i = sd.id(t + k, f), e = {}; for (const r of TRH) e[r] = nl6(kq, i, r, 0)[5]; for (const q of kq.toHop) Tm = Math.max(Tm, Math.abs(ghep(q.hs, r => e[r]))); } const Tgh = 0.1 * vl.Rb * b * b * h / 1e6; if (Tm > Tgh) loi.push({ s: 'DN', kieu: 'xoan', mo: `Dầm khung sàn ${f === inp.tang ? 'mái' : 'tầng ' + (f + 1)}: mô men xoắn vượt 0,1·Rb·b²·h` });
  const o = { f, b, h, bf, S, hf, dy, mep, Tm, Tgh, goi: { ...goi, B }, nh, loi, ok: !loi.length };
  if (!o.ok) return o;
  o.tren = { A: nT.r[0], B: nT.r[1], C: nT.r[2] }; o.duoi = { AB: nD.r[0], BC: nD.r[1] }; o.d1 = nT.d1;
  const h0 = Math.min(o.tren.A.kn.h0, o.tren.B.kn.h0, o.tren.C.kn.h0);
  // cắt lý thuyết của thanh tăng cường: nơi 2Ød1 đủ chịu mô men bao âm
  const kn1 = khaNangUon(2 * fA(o.d1), b, h, c + 10 + o.d1 / 2, vl).M; o.kn1 = kn1;
  const qcat = tr => { let q = 0; const [y0, y1] = tr === AB ? [mep.A, mep.Bt] : [mep.Bp, mep.C]; for (const p of dy) if (tr.includes(p.t) && p.y >= y0 - 1e-6 && p.y <= y1 + 1e-6) q = Math.max(q, Math.abs(p.Qmin), Math.abs(p.Qmax)); for (const y of [y0, y1]) q = Math.max(q, Math.abs(tai(y, 'Qmin', tr)[0]), Math.abs(tai(y, 'Qmax', tr)[0])); return q; };
  o.cat = {}; for (const [n, tr] of [['AB', AB], ['BC', BC]]) { const [y0, y1] = tr === AB ? [mep.A, mep.Bt] : [mep.Bp, mep.C], Ln = (y1 - y0) * 1000, Q = qcat(tr), Qnc = 0.3 * vl.Rb * b * h0 / 1e3;
    const lonHon = d => { let q = 0; for (const p of dy) if (tr.includes(p.t) && p.y * 1000 > y0 * 1000 + d - 1 && p.y * 1000 < y1 * 1000 - d + 1) q = Math.max(q, Math.abs(p.Qmin), Math.abs(p.Qmax)); return q; };
    o.cat[n] = chonDaiNhip(Q, lonHon, Ln, b, h, h0, vl); const g = o.cat[n].goi;
    if (Q > Qnc || !g.ok) loi.push({ s: 'DN', kieu: 'cat', mo: `Dầm khung sàn ${f === inp.tang ? "mái" : "tầng " + (f + 1)}: không đủ chịu cắt` }); }
  const cat = (y0, dau, tr) => { let xa = 0; for (const p of dy) if (tr.includes(p.t)) { const d = (p.y - y0) * dau; if (d > 0 && d < inp.L2 / 2 && -p.Mmin > kn1) xa = Math.max(xa, d * 1000); }
    const c2 = o.cat[tr === AB ? 'AB' : 'BC'], w = Math.max(c2.Q * 1e3 / (2 * c2.goi.qsw) + 5 * o.d1, 20 * o.d1); return { xa, w, c2, L: Math.min(tron(Math.max(xa + (xa ? w : 0), c2.Ln / 4), 50), c2.Ln / 2) }; };
  o.catThep = { A: cat(mep.A, 1, AB), Bt: cat(mep.Bt, -1, AB), Bp: cat(mep.Bp, 1, BC), C: cat(mep.C, -1, BC) };
  // cốt treo tại dầm phụ hành lang
  { const h01 = h0, q1 = dy.filter(p => p.t === 'BH').at(-1), q2 = dy.find(p => p.t === 'HC'); let F = 0; kq.toHop.forEach(cb => { let s = 0; for (const t in cb.hs) s += cb.hs[t] * (q1.v[t][1] - q2.v[t][1]); F = Math.max(F, s); });
    const hs = h01 - sec.DP[1], Asw = Math.max(0, F * 1e3 * (1 - hs / h01) / vl.Rsw), n = Math.max(2, Math.ceil(Asw / (2 * fA(o.cat.BC.goi.dd)) / 2) * 2); o.treo = { F, hs, h0: h01, Asw, n, dd: o.cat.BC.goi.dd }; }
  return o;
}

// ---------- CỘT ----------
// Lưới thanh: nb thanh trên mỗi cạnh b, nh thanh trên mỗi cạnh h
export function luoiCot(b, h, nb, nh, d, c, dd) { const a = c + dd + d / 2, p = []; for (let i = 0; i < nb; i++) { const x = -b / 2 + a + i * (b - 2 * a) / (nb - 1); p.push([x, -h / 2 + a], [x, h / 2 - a]); } for (let j = 1; j < nh - 1; j++) { const y = -h / 2 + a + j * (h - 2 * a) / (nh - 1); p.push([-b / 2 + a, y], [b / 2 - a, y]); } return p; }
const NG = 12;
// Biểu đồ tương tác theo mô hình biến dạng phi tuyến (biểu đồ bê tông 2 đoạn thẳng)
export class TuongTac {
  constructor(b, h, bars, d, vl) { Object.assign(this, { b, h, bars, d, vl }); this.As1 = fA(d); this.Ast = bars.length * this.As1; const n = 14; this.fib = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) this.fib.push([(-0.5 + (i + 0.5) / n) * b, (-0.5 + (j + 0.5) / n) * h]); this.dA = b * h / n / n; this.cache = new Map();
    this.Nmax = vl.Rb * b * h + vl.Rsc * this.Ast; }
  luc(g, c) { const cs = Math.cos(g), sn = Math.sin(g), { b, h, vl } = this, D = b * cs + h * sn, t = D / 2; // g: hướng thớ nén; c: chiều cao vùng nén
    const et = c <= D ? 0.0035 : 0.0035 - 0.0015 * (1 - D / c); let N = 0, Mx = 0, My = 0;
    for (const [x, y] of this.fib) { const u = t - (x * cs + y * sn), e = et * (1 - u / c); if (e <= 0) continue; const s = Math.min(e / 0.0015, 1) * vl.Rb * this.dA; N += s; Mx += s * x; My += s * y; }
    for (const [x, y] of this.bars) { const u = t - (x * cs + y * sn), e = et * (1 - u / c), s = Math.max(-vl.Rs, Math.min(vl.Rsc, e * ES)) * this.As1; N += s; Mx += s * x; My += s * y; }
    return [N, Mx, My]; }
  duong(N) { // đường giới hạn (Mx, My) tại lực nén N (N)
    const B = 1e5, i0 = Math.floor(N / B), t = N / B - i0, p = this.nut(i0 * B), q = this.nut((i0 + 1) * B); return p.map((a, i) => [a[0] + t * (q[i][0] - a[0]), a[1] + t * (q[i][1] - a[1])]); }
  nut(NN) { const k = NN; if (this.cache.has(k)) return this.cache.get(k); const out = [];
    for (let i = 0; i <= NG; i++) { const g = i / NG * Math.PI / 2; let a = 1, z = 50 * (this.b + this.h); if (this.luc(g, z)[0] < NN) { out.push([0, 0]); continue; } for (let it = 0; it < 34; it++) { const m = Math.sqrt(a * z); if (this.luc(g, m)[0] < NN) a = m; else z = m; } const r = this.luc(g, z); out.push([Math.max(0, r[1]), Math.max(0, r[2])]); }
    this.cache.set(k, out); return out; }
  heSo(N, Mx, My) { // tỉ số nội lực / khả năng theo phương mô men (N, Nmm)
    const p = this.duong(N), x = Math.abs(Mx), y = Math.abs(My), m = Math.hypot(x, y); if (!m) return N / this.Nmax; let best = 0; const dx = x / m, dy = y / m;
    const pt = [[p[0][0], 0], ...p, [0, p[NG][1]]]; for (let i = 1; i < pt.length; i++) { const [x1, y1] = pt[i - 1], [x2, y2] = pt[i], det = dx * (y1 - y2) - dy * (x1 - x2); if (Math.abs(det) < 1e-9) continue; const t = (x1 * (y1 - y2) - y1 * (x1 - x2)) / det, s = (dx * y1 - dy * x1) / det; if (s >= -1e-6 && s <= 1 + 1e-6 && t > best) best = t; }
    return best ? m / best : 99; }
}
export function lechTam(o, b, h, l0, vl, l, mus = 0.015, tl) { // o: N (kN), Mx (theo b), My (theo h)
  const N = Math.max(o.N, 1), r = { ...o };
  for (const [q, d, w, t] of [['Mx', b, h, 'x'], ['My', h, b, 'y']]) { const M = Math.abs(o[q]), e1 = M / N * 1000, ea = Math.max(l / 600, d / 30, 10), e0 = Math.max(e1, ea), lam = l0 / (0.288 * d); let eta = 1, Ncr = Infinity, D = 0, de = 0, phl = 0;
    if (lam > 14) { const I = w * d ** 3 / 12; de = Math.min(Math.max(e0 / d, 0.15), 1.5); const a = 45, z = d / 2 - a; const m1 = N * (e0 / 1000 + z / 1000), ml = tl.N * (Math.max(Math.abs(tl[q]) / Math.max(tl.N, 1), ea / 1000) + z / 1000); phl = Math.min(2, 1 + ml / m1); const kb = 0.15 / (phl * (0.3 + de)), Is = mus * b * h * z * z; D = kb * vl.Eb * I + 0.7 * ES * Is; Ncr = Math.PI ** 2 * D / l0 ** 2 / 1000; eta = N < Ncr ? 1 / (1 - N / Ncr) : 99; }
    r[t] = { M, e1, ea, e0, lam, eta, Ncr, D, de, phl, Ms: N * e0 / 1000 * eta }; }
  return r;
}
// Phương pháp gần đúng (GS. Nguyễn Đình Cống) – dùng ước lượng Ast ban đầu và đối chiếu
export function congAst(r, b, h, vl, a = 45) {
  const doi = r.x.Ms / b > r.y.Ms / h, [B, H] = doi ? [h, b] : [b, h], [m1, m2] = doi ? [r.x, r.y] : [r.y, r.x], h0 = H - a, Za = H - 2 * a, N = r.N * 1e3, x1 = N / (vl.Rb * B), m0 = x1 <= h0 ? 1 - 0.6 * x1 / h0 : 0.4;
  const M = m1.Ms + m0 * m2.Ms * H / B, e0 = M * 1e6 / N, ea = m1.ea + 0.2 * m2.ea, e = e0 + H / 2 - a, eps = e0 / h0; let Ast, th, ct = {};
  if (eps <= 0.3) { const lam = Math.max(r.x.lam, r.y.lam), phi = lam <= 14 ? 1 : 1.028 - 0.0000288 * lam * lam - 0.0016 * lam, ge = 1 / ((0.5 - eps) * (2 + eps)), pe = phi + (1 - phi) * eps / 0.3; th = 1; ct = { lam, phi, ge, pe }; Ast = (ge * N / pe - vl.Rb * b * h) / (vl.Rsc - vl.Rb); }
  else if (x1 > vl.xiR * h0) { const x = (vl.xiR + (1 - vl.xiR) / (1 + 50 * eps * eps)) * h0; th = 2; ct = { x }; Ast = (N * e - vl.Rb * B * x * (h0 - x / 2)) / (0.4 * vl.Rsc * Za); }
  else { th = 3; Ast = N * (e + 0.5 * x1 - h0) / (0.4 * vl.Rs * Za); }
  return { doi, B, H, h0, Za, x1, m0, M, e0, ea, e, eps, th, ct, Ast };
}
export function phuongAnCot(b, h, vl, inp, dd) { const out = []; for (const d of DK) for (let nb = 2; nb <= 5; nb++) for (let nh = 2; nh <= 6; nh++) { const a = inp.cc + dd + d / 2, sb = (b - 2 * a) / (nb - 1), sh = (h - 2 * a) / (nh - 1); if (sb > 300 || sh > 300 || sb < d + 50 || sh < d + 50 || (h > b && nh < nb)) continue; const n = 2 * nb + 2 * (nh - 2), As = n * fA(d), mu = As / (b * h) * 100; if (mu < inp.mumin || mu > 4) continue; out.push({ d, nb, nh, n, As, mu }); } return out.sort((p, q) => p.As - q.As || p.n - q.n); }

const BO = new Map(); // dùng chung biểu đồ tương tác giữa các cột cùng tiết diện
export function tkCot(kq, k, loai, vl) { // loai 'B' hoặc 'AC'
  const { inp, sec, sd } = kq, [b, h] = sec[loai === 'B' ? 'CB' : 'CA'], nhom = [], cots = loai === 'B' ? ['B'] : ['A', 'C'], dd = 8, bo = BO;
  const lay = p => { const key = `${b}-${h}-${p.d}-${p.nb}-${p.nh}-${vl.Rb}-${vl.Rs}-${vl.Rsc}-${inp.cc}`; if (bo.size > 400) bo.clear(); if (!bo.has(key)) bo.set(key, new TuongTac(b, h, luoiCot(b, h, p.nb, p.nh, p.d, inp.cc, dd), p.d, vl)); return bo.get(key); };
  const pas = phuongAnCot(b, h, vl, inp, dd), loi = [];
  for (let f = 1; f <= sd.nf; f += 2) { const tangs = [f, f + 1].filter(t => t <= sd.nf), nl = [];
    for (const t of tangs) for (const c of cots) { const i = sd.id(`cot${c}${k}`, t), l = sd.Hs[t - 1] * 1000, l0 = inp.mu * l, ds0 = nlCotTH(kq, i), tl = nlCotTH({ ...kq, toHop: [{ hs: { TT: 1 } }] }, i); for (const o of ds0) nl.push({ ...lechTam(o, b, h, l0, vl, l, 0.015, tl[o.vt === 'chan' ? 0 : 1]), l, l0, tang: t, cot: c, tl: tl[o.vt === 'chan' ? 0 : 1] }); }
    // chỉ giữ các cặp nguy hiểm để dò nhanh, sau đó kiểm tra lại toàn bộ
    for (const o of nl) o.cong = o.N > 0 ? congAst(o, b, h, vl) : { Ast: 0 };
    const kq1 = (T, o) => o.N > 0 ? T.heSo(o.N * 1e3, o.x.Ms * 1e6, o.y.Ms * 1e6) : 0;
    const manh = pas.length ? lay(pas[Math.floor(pas.length / 2)]) : null, ds = manh ? nl.map(o => [kq1(manh, o), o]).sort((a, b2) => b2[0] - a[0]).map(x => x[1]) : nl;
    const AsC = inp.cong ? Math.max(0, ...nl.map(o => o.cong.Ast)) : 0, oC = nl.reduce((a, o) => o.cong.Ast > a.cong.Ast ? o : a);
    const tinh = (p, nhanh) => { const T = lay(p); let mx = { k: 0 }; for (const o of ds) { const k1 = o.N > 0 ? T.heSo(o.N * 1e3, o.x.Ms * 1e6, o.y.Ms * 1e6) : 0; if (k1 > mx.k) { mx = { k: k1, o }; if (nhanh && k1 > 1) return mx; } } return mx; };
    let chon = null, mx = null; const dat = pas.filter(p => p.As >= AsC);
    if (dat.length && tinh(dat.at(-1), true).k <= 1) for (const p of dat) { mx = tinh(p, true); if (mx.k <= 1) { chon = p; break; } }
    if (!chon) { loi.push({ s: loai === 'B' ? 'CB' : 'CA', kieu: 'cot', mo: `Cột ${loai === 'B' ? 'trục B' : 'trục A, C'} tầng ${tangs.join('–')}: tiết diện ${b}×${h} không đủ` }); chon = pas.at(-1) || { d: 25, nb: 3, nh: 3, n: 8, As: 8 * fA(25), mu: 8 * fA(25) / b / h * 100 }; mx = tinh(chon); }
    const T = lay(chon), Nm = nl.reduce((p, q) => q.N > p.N ? q : p), h0 = h - inp.cc - dd - chon.d / 2, Qy = Math.max(...nl.map(o => Math.abs(o.Qy))), Qx = Math.max(...nl.map(o => Math.abs(o.Qx)));
    const s1 = 100, s2 = Math.floor(Math.min(15 * chon.d, 500, b, 300) / 50) * 50, Qb = 0.5 * vl.Rbt * b * h0 / 1e3, kc = khaNangCat(dd, s2, b, h0, vl), kcx = khaNangCat(dd, s2, h, b - inp.cc - dd - chon.d / 2, vl), lam = Math.max(Nm.x.lam, Nm.y.lam), phi = 0.9 , Nu = phi * (vl.Rb * b * h + vl.Rsc * chon.As) / 1e3;
    if (Nm.N > Nu) loi.push({ s: loai === 'B' ? 'CB' : 'CA', kieu: 'nen', mo: `Cột ${loai === 'B' ? 'trục B' : 'trục A, C'} tầng ${tangs.join('–')}: vượt khả năng nén đúng tâm` });
    if (Qy > kc.Q || Qx > kcx.Q) loi.push({ s: loai === 'B' ? 'CB' : 'CA', kieu: 'cat', mo: `Cột ${loai === 'B' ? 'trục B' : 'trục A, C'} tầng ${tangs.join('–')}: không đủ chịu cắt` });
    const giang = { b: h > 400 && chon.nh > 2 || chon.nh > 4 ? chon.nh - 2 : 0, h: b > 400 && chon.nb > 2 || chon.nb > 4 ? chon.nb - 2 : 0 };
    nhom.push({ tangs, p: chon, T, nl, tt: mx.o, k: mx.k, cong: mx.o.cong, AsC, oC, Nm, Nu, phi, lam, dd: Math.max(dd, tron(chon.d / 4, 2)), s1, s2, Qy, Qx, Qb, kc, kcx, h0, lap: neo(chon.d, vl, inp.noi || 1.2), giang }); }
  // tầng trên không nhiều thép hơn tầng dưới là hợp lý; nếu ngược lại vẫn giữ theo tính toán
  return { loai, b, h, nhom, loi, cots };
}

export function sanBo(inp) { // tiết diện sơ bộ
  const r5 = x => tron(x, 50), g = inp.tang, q = 14, S = { CA: inp.L1 * inp.L2 / 2, CB: inp.L1 * inp.L2 }, vl = vatLieu(inp), o = { ct: {} };
  const dam = (L, m) => r5(L * 1000 / m); o.DN = [220, dam(inp.L2, 10)]; o.DD = [220, dam(inp.L1, 12)]; o.DP = [220, dam(inp.L1, 15)];
  for (const [n, k] of [['CA', 1.3], ['CB', 1.2]]) { const N = g * q * S[n], A = k * N * 1e3 / vl.Rb; let b = Math.max(300, r5(Math.sqrt(A / 1.4) - 25)), h = Math.max(b, r5(A / b)); o[n] = [b, h]; o.ct[n] = { S: S[n], N, A, k }; }
  return o;
}
export function thietKe(inp) {
  const vl = vatLieu(inp), sb = sanBo(inp), sec = {}; for (const n of ['DN', 'DD', 'DP', 'CA', 'CB']) sec[n] = [...(inp.tudong ? sb[n] : inp.sec[n])];
  const nk = [], nT = inp.buoc + 1, khac = Array.from({ length: Math.ceil(nT / 2) }, (_, i) => i + 1), dx = k => Math.min(k, nT + 1 - k), chinh = dx(inp.truc); let kq, khungs, doc, loi;
  const mot = k => { const dam = []; for (let f = 1; f <= inp.tang; f++) dam.push(tkDam(kq, k, f, vl)); return { dam, cot: { B: tkCot(kq, k, 'B', vl), AC: tkCot(kq, k, 'AC', vl) } }; }, loiK = o => [...o.dam.flatMap(d => d.loi), ...o.cot.B.loi, ...o.cot.AC.loi];
  for (let lan = 1; lan <= 20; lan++) { kq = phanTich(inp, sec); khungs = { [chinh]: mot(chinh) }; loi = loiK(khungs[chinh]); let o = 'khung chọn'; doc = null;
    if (!loi.length || !inp.tudong) { for (const k of khac) if (k !== chinh) { khungs[k] = mot(k); const l = loiK(khungs[k]).map(x => ({ ...x, mo: `Khung trục ${k}. ${x.mo}` })); loi.push(...l); if (l.length && inp.tudong) break; } }
    if (!loi.length || !inp.tudong) { doc = tkTuyenAll(kq, vl); loi.push(...doc.flatMap(d => d.loi)); }
    nk.push({ lan, sec: JSON.parse(JSON.stringify(sec)), loi });
    if (!loi.length || !inp.tudong) break; const can = new Set(loi.map(l => l.s));
    for (const n of can) { const [b, h] = sec[n]; if (n[0] === 'D') { const L = (n === 'DN' ? inp.L2 : inp.L1) * 1000; if (h < tron(L / (n === 'DP' ? 11 : 9), 50)) sec[n] = [b, h + 50]; else if (b < 300) sec[n] = [b === 220 ? 250 : 300, h]; else sec[n] = [b, h + 50]; } else sec[n] = h - b >= 150 ? [b + 50, h] : [b, h + 50]; } }
  doc ||= tkTuyenAll(kq, vl);
  return { inp, vl, sb, sec: kq.sec, kq, dam: khungs[chinh].dam, cot: khungs[chinh].cot, khungs, dx, doc, nk, loi };
}
