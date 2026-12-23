// Dầm liên tục nhiều nhịp trong khung không gian: dầm dọc trục A, B, C; dầm phụ hành lang; dầm phụ giữa ô AB
import { fA } from './data.js';
import { mqDam, nl6, ghep, TRH } from './engine.js';
import { boChon, chonDaiNhip, khaNangUon } from './design.js';
const tron = (x, n) => Math.ceil(x / n - 1e-9) * n;

export function cacTuyen(kq) { const { inp, sec } = kq, nf = inp.tang, nb = inp.buoc, L1 = inp.L1 * 1000, out = [], nh = nf > 1 ? [[Array.from({ length: nf - 1 }, (_, i) => i + 1), 'dh'], [[nf], 'mai']] : [[[nf], 'mai']];
  for (const [san, g] of nh) { const goiX = w => Array.from({ length: nb + 1 }, (_, i) => ({ x: i * L1, w, ten: `${i + 1}` })), n = Array.from({ length: nb }, (_, i) => i + 1), duoi = g === 'mai' ? ' mái' : '';
    for (const t of ['A', 'B', 'C']) out.push({ ma: `DD-${t}${g === 'mai' ? 'm' : ''}`, ten: `Dầm dọc trục ${t}${duoi}`, sk: 'DD', san, nhom: g, bien: t !== 'B', oS: t === 'C' ? inp.L2 * 1000 - inp.hl * 1000 : inp.L1 * 500, goi: goiX(sec[t === 'B' ? 'CB' : 'CA'][0]), cot: true, tags: [n.map(i => t === 'C' ? [`C${i}`] : [`${t}t${i}`, `${t}p${i}`])], phu: t === 'C' ? [] : n.map(i => ({ x: (i - 0.5) * L1, nhip: i - 1 })) });
    out.push({ ma: `DP-H${g === 'mai' ? 'm' : ''}`, ten: `Dầm phụ hành lang${duoi}`, sk: 'DP', san, nhom: g, bien: false, oS: inp.hl * 1000, goi: goiX(sec.DN[0]), cot: false, tags: [n.map(i => [`H${i}`])], phu: [] });
    out.push({ ma: `DP-P${g === 'mai' ? 'm' : ''}`, ten: `Dầm phụ giữa ô AB${duoi}`, sk: 'DP', san, nhom: g, bien: false, oS: inp.L1 * 500, goi: [{ x: 0, w: sec.DD[0], ten: 'A' }, { x: inp.L2 * 1000, w: sec.DD[0], ten: 'B' }], cot: false, tags: n.map(i => [[`P${i}`]]), phu: [] }); }
  return out; }

export function tkTuyen(kq, T, vl) { const { inp, sec, sd, toHop } = kq, [b, h] = sec[T.sk], c = inp.cd, hf = inp.hs, nN = T.goi.length - 1, dy = Array.from({ length: nN }, () => []); let Tm = 0;
  for (const f of T.san) for (const day of T.tags) day.forEach((tg, j) => { let x0 = T.goi[j].x, q = 0; for (const t of tg) { const i = sd.id(t, f), l = sd.mem[i].len, n = tg.length > 1 ? 12 : 24; for (let s = 0; s <= n; s++) { const x = l * s / n, v = {}; for (const r of TRH) v[r] = mqDam(kq, i, r, x); let p = dy[j][q]; if (!p) p = dy[j][q] = { x: x0 + x * 1000, Mmin: 1e9, Mmax: -1e9, Qa: 0 }; q++;
        for (const o of toHop) { const M = ghep(o.hs, r => v[r][0]), Q = Math.abs(ghep(o.hs, r => v[r][1])); if (M < p.Mmin) { p.Mmin = M; p.t0 = o; } if (M > p.Mmax) { p.Mmax = M; p.t1 = o; } if (Q > p.Qa) p.Qa = Q; } }
      const e = {}; for (const r of TRH) e[r] = nl6(kq, i, r, 0)[5]; for (const o of toHop) Tm = Math.max(Tm, Math.abs(ghep(o.hs, r => e[r]))); x0 += l * 1000; } });
  const tai = (ds, x, k) => { for (let i = 1; i < ds.length; i++) if (x <= ds[i].x + 1e-6 && ds[i].x > ds[i - 1].x) { const t = (x - ds[i - 1].x) / (ds[i].x - ds[i - 1].x); return [ds[i - 1][k] + t * (ds[i][k] - ds[i - 1][k]), t < 0.5 ? ds[i - 1] : ds[i]]; } return [ds.at(-1)[k], ds.at(-1)]; };
  const nhip = dy.map((ds, j) => { const x0 = T.goi[j].x + T.goi[j].w / 2, x1 = T.goi[j + 1].x - T.goi[j + 1].w / 2, tr = ds.filter(p => p.x >= x0 && p.x <= x1), m = tr.reduce((a, p) => p.Mmax > a.Mmax ? p : a), Q = Math.max(tai(ds, x0, 'Qa')[0], tai(ds, x1, 'Qa')[0], ...tr.map(p => p.Qa)); return { x0, x1, Ln: x1 - x0, ds, M: Math.max(0, m.Mmax), th: m.t1, Q }; });
  const goi = T.goi.map((g, j) => { let M = 0, th = toHop[0]; for (const [k, x] of [[j - 1, g.x - g.w / 2], [j, g.x + g.w / 2]]) if (nhip[k]) { const [v, p] = tai(nhip[k].ds, x, 'Mmin'); if (-v > M) { M = -v; th = p.t0; } } return { ...g, M, th }; });
  const S = Math.min(6 * hf, nhip[0].Ln / 6, (T.oS - b) / 2), bf = b + (T.bien ? 1 : 2) * S, { nhom } = boChon(b, h, c, vl), nT = nhom(goi.map(g => [g.M]), true), nD = nhom(nhip.map(n => [n.M, bf, hf]), false), G = { ...T, b, h, hf, bf, S, goi, nhip, loi: [], Tm, Tgh: 0.1 * vl.Rb * b * b * h / 1e6, sanTen: T.nhom === 'mai' ? 'mái' : `tầng 2–${inp.tang}`.replace(/tầng 2–2$/, 'tầng 2') };
  if (!nT || !nD) { G.loi.push({ s: T.sk, kieu: 'uon', mo: `${T.ten}: tiết diện ${b}×${h} không đủ chịu uốn` }); G.ok = false; return G; }
  G.ok = true; G.d1 = nT.d1; goi.forEach((g, j) => { g.thep = nT.r[j]; }); nhip.forEach((n, j) => { n.thep = nD.r[j]; }); const h0 = Math.min(...nT.r.map(x => x.kn.h0)), kn1 = khaNangUon(2 * fA(G.d1), b, h, c + 10 + G.d1 / 2, vl).M; G.kn1 = kn1;
  nhip.forEach((n, j) => { n.cat = chonDaiNhip(n.Q, d => Math.max(0, ...n.ds.filter(p => p.x > n.x0 + d - 1 && p.x < n.x1 - d + 1).map(p => p.Qa)), n.Ln, b, h, h0, vl); if (!n.cat.goi.ok || n.Q > n.cat.Qnc) G.loi.push({ s: T.sk, kieu: 'cat', mo: `${T.ten}: không đủ chịu cắt` });
    const cat = dau => { let xa = 0; const y0 = dau > 0 ? n.x0 : n.x1; for (const p of n.ds) { const d = (p.x - y0) * dau; if (d > 0 && d < n.Ln / 2 && -p.Mmin > kn1) xa = Math.max(xa, d); } const w = Math.max(n.Q * 1e3 / (2 * n.cat.goi.qsw) + 5 * G.d1, 20 * G.d1); return Math.min(tron(Math.max(xa + (xa ? w : 0), n.Ln / 4), 50), n.Ln / 2); }; goi[j].P = cat(1); goi[j + 1].T = cat(-1); n.treo = []; });
  for (const p of T.phu) { const n = nhip[p.nhip]; let F = 0; for (const f of T.san) for (const day of T.tags) { const [a, z] = day[p.nhip].map(t => sd.id(t, f)), v = {}; for (const r of TRH) v[r] = mqDam(kq, a, r, sd.mem[a].len)[1] - mqDam(kq, z, r, 0)[1]; for (const o of toHop) F = Math.max(F, ghep(o.hs, r => v[r])); }
    const hs = h0 - sec.DP[1], A = Math.max(0, F * 1e3 * (1 - hs / h0) / vl.Rsw), dd = n.cat.goi.dd; n.treo.push({ x: p.x, F, hs, h0, Asw: A, n: Math.max(2, Math.ceil(A / (2 * fA(dd)) / 2) * 2), dd, b: sec.DP[0], hp: sec.DP[1] }); }
  if (Tm > G.Tgh) G.loi.push({ s: T.sk, kieu: 'xoan', mo: `${T.ten}: mô men xoắn vượt 0,1·Rb·b²·h` });
  return G; }
export const tkTuyenAll = (kq, vl) => cacTuyen(kq).map(T => tkTuyen(kq, T, vl));

// Đưa dầm khung ngang về cùng dạng để dùng chung phần vẽ chi tiết
export function chuanDN(tk, D, k) { const { inp, sec } = tk, L2 = inp.L2 * 1000, hA = sec.CA[1], hB = sec.CB[1], P = { x: L2 + inp.hl * 1000, F: D.treo.F, n: D.treo.n, dd: D.treo.dd, b: sec.DP[0], hp: sec.DP[1] }, g = D.catThep;
  return { ma: `DN-${k}`, ten: `Dầm ngang trục ${k}, sàn ${D.f === inp.tang ? 'mái' : 'tầng ' + (D.f + 1)}`, sk: 'DN', cot: true, b: D.b, h: D.h, hf: D.hf, bf: D.bf, d1: D.d1, ok: D.ok, D,
    goi: [{ x: 0, w: hA, ten: 'A', M: D.goi.A.M, thep: D.tren.A, P: g.A.L }, { x: L2, w: hB, ten: 'B', M: D.goi.B.M, thep: D.tren.B, T: g.Bt.L, P: g.Bp.L }, { x: 2 * L2, w: hA, ten: 'C', M: D.goi.C.M, thep: D.tren.C, T: g.C.L }],
    nhip: [{ x0: hA / 2, x1: L2 - hB / 2, Ln: D.cat.AB.Ln, M: D.nh.AB.M, thep: D.duoi.AB, cat: D.cat.AB, treo: [] }, { x0: L2 + hB / 2, x1: 2 * L2 - hA / 2, Ln: D.cat.BC.Ln, M: D.nh.BC.M, thep: D.duoi.BC, cat: D.cat.BC, treo: [P] }] }; }
