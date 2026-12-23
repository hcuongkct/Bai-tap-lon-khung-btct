// Khai triển thép thành từng loại thanh, đánh số hiệu và thống kê khối lượng
import { fA } from './data.js';
import { neo, gop } from './design.js';
import { chuanDN } from './tuyen.js';
const r10 = x => Math.round(x / 10) * 10;
export function vungDaiCot(tk, g, t, loai) { // các đoạn bố trí đai cột tầng t, cao độ tính từ mặt sàn dưới (mm)
  const H = tk.kq.sd.Hs[t - 1] * 1000, hd = tk.sec.DN[1], tren = Math.ceil(Math.max(tk.cot[loai].h, (H - hd) / 6, 450) / 50) * 50, duoi = Math.max(g.lap, tren);
  return [{ y0: 0, y1: duoi, s: g.s1 }, { y0: duoi, y1: H - hd - tren, s: g.s2 }, { y0: H - hd - tren, y1: H - hd, s: g.s1 }, { y0: H - hd, y1: H, s: g.s1, nut: 1 }].filter(z => z.y1 - z.y0 > 20);
}
export const soDai = v => Math.max(1, Math.round((v.y1 - v.y0) / v.s));
// Danh sách thanh của một dầm liên tục (tọa độ mm theo trục dầm)
export function thanhDam(G, tk, them, ck, bo = 1) {
  const { inp, vl } = tk, c = inp.cd, cc = G.cot ? inp.cc : c, m = G.goi.length - 1, w0 = G.goi[0].w, wn = G.goi[m].w, xL = G.goi[0].x - w0 / 2 + cc, xR = G.goi[m].x + wn / 2 - cc, moc = (d, w) => r10(Math.max(neo(d, vl) - (w - cc), 15 * d)), ds = [], sh = { goi: [], nhip: [], gia: [], dai: [] };
  const add = (o, n, mo) => { const t = o.x1 - o.x0, a = [o.m0 && r10(o.m0), r10(t), o.m1 && r10(o.m1)].filter(Boolean), k = o.m0 && o.m1 ? 'U' : o.m0 || o.m1 ? 'L' : 'I'; if (k === 'L' && !o.m0) a.reverse(); const [so, L] = them(ck, { k, a }, o.d, t + (o.m0 || 0) + (o.m1 || 0) + (o.noi || 0) * neo(o.d, vl, 1.2), n * bo, mo); ds.push({ ...o, so, n, L, mo }); return so; };
  { const d = G.d1, k0 = moc(d, w0), k1 = moc(d, wn), noi = Math.max(0, Math.ceil((xR - xL + k0 + k1) / 11700) - 1); G.noi = noi; sh.suot = add({ x0: xL, x1: xR, d, m0: k0, m1: k1, noi, lop: 't1' }, 2, 'Thép trên chạy suốt' + (noi ? ` (kể ${noi} mối nối)` : '')); }
  G.goi.forEach((g, j) => { const [n, d] = g.thep.g[1] || [0]; if (!n) return; const o = { d, lop: 't2', j, x0: j ? g.x - g.w / 2 - g.T : xL, x1: j < m ? g.x + g.w / 2 + g.P : xR }; if (!j) o.m0 = moc(d, w0); if (j === m) o.m1 = moc(d, wn); sh.goi[j] = add(o, n, j && j < m ? 'Tăng cường gối giữa' : 'Tăng cường gối biên'); });
  G.nhip.forEach((s, j) => { sh.nhip[j] = gop(s.thep.g).map(([n, d], i) => { const la = neo(d, vl), o = { d, lop: 'd', j, i }; for (const [e, g, x] of [[0, G.goi[j], s.x0], [1, G.goi[j + 1], s.x1]]) { const bien = e ? j === m - 1 : !j, sg = e ? 1 : -1; if (bien) { o[`x${e}`] = e ? xR : xL; const thieu = la - (g.w - cc); if (thieu > 0) o[`m${e}`] = r10(Math.max(thieu, 10 * d)); } else o[`x${e}`] = x + sg * Math.min(la, Math.max(g.w - cc, 15 * d)); } return add(o, n, 'Thép dưới'); });
    if (G.h >= 700) sh.gia[j] = add({ d: 12, lop: 'g', j, x0: s.x0 - 150, x1: s.x1 + 150 }, 2 * Math.floor((G.h - 100) / 400), 'Cốt giá');
    const q = s.cat; q.nd = 2 * (Math.floor(q.a1 / q.goi.s) + 1); q.ng = Math.max(0, Math.ceil((q.Ln - 2 * q.a1) / q.giua.s) - 1); const w = G.b - 2 * c, t = G.h - 2 * c, dd = q.goi.dd, nt = s.treo.reduce((a, p) => a + p.n, 0); const [so, L] = them(ck, { k: 'O', a: [w, t] }, dd, 2 * (w + t) + 20 * dd, (q.nd + q.ng + nt) * bo, 'Đai dầm'); sh.dai[j] = so; ds.push({ lop: 'dai', so, d: dd, n: q.nd + q.ng + nt, L, a: [w, t], j }); });
  G.sh = sh; G.thanh = ds; return G; }
function boDanh(rows, bang) { const so = new Map(); return (ck, hinh, d, dai, n, mo) => { const L = Math.ceil(dai / 50 - 1e-6) * 50, key = `${ck}|${hinh.k}|${d}|${L}|${hinh.a?.map(x => Math.round(x / 50))}`; let r = so.get(key); if (!r) { r = { so: rows.length + 1, ck, hinh, d, L, n: 0, mo, bang }; rows.push(r); so.set(key, r); } r.n += n; return [r.so, r.L]; }; }
const tongHop = (rows) => { const theoD = {}; for (const r of rows) { r.tong = r.n * r.L / 1000; r.kl = r.tong * fA(r.d) * 7850 / 1e6; theoD[r.d] = (theoD[r.d] || 0) + r.kl; } return { rows, theoD, tong: rows.reduce((s, r) => s + r.kl, 0) }; };
export function thongKe(tk) {
  const { inp, vl, sec, dam, cot, kq } = tk, all = [], them = boDanh(all, 'khung'), cc = inp.cc, L2 = inp.L2 * 1000;
  tk.dn = dam.filter(D => D.ok).map(D => { const G = thanhDam(chuanDN(tk, D, inp.truc), tk, them, 'Dầm'), s = G.sh; D.G = G; D.noi = G.noi; D.sh = { suot: s.suot, A: s.goi[0], B: s.goi[1], C: s.goi[2], duoi: { AB: s.nhip[0], BC: s.nhip[1] }, dai: { AB: s.dai[0], BC: s.dai[1] } }; return G; });
  for (const [loai, C] of Object.entries(cot)) for (const g of C.nhom) { g.sh = {}; const { b, h } = C, dd = g.dd, tr = loai === 'B' ? 'trục B' : 'trục A, C';
    for (const t of g.tangs) { const H = kq.sd.Hs[t - 1] * 1000, mai = t === inp.tang, k = mai ? Math.max(neo(g.p.d, vl) - (sec.DN[1] - cc), 10 * g.p.d) : 0, L = mai ? H - cc + k : H + g.lap; g.sh[t] = them('Cột', mai ? { k: 'L', a: [k, H - cc] } : { k: 'I', a: [L] }, g.p.d, L, g.p.n * C.cots.length, `Thép dọc cột ${tr}, tầng ${t}`)[0]; if (mai) g.moc = r10(k);
      const nd = vungDaiCot(tk, g, t, loai).reduce((s, x) => s + soDai(x), 0) * C.cots.length, w = b - 2 * cc, v = h - 2 * cc; g.shd = them('Cột', { k: 'O', a: [w, v] }, dd, 2 * (w + v) + 20 * dd, nd, `Đai cột ${tr}`)[0];
      if (g.giang.b) g.shb = them('Cột', { k: 'S', a: [w] }, dd, w + 20 * dd, nd * g.giang.b, 'Đai móc')[0]; if (g.giang.h) g.shh = them('Cột', { k: 'S', a: [v] }, dd, v + 20 * dd, nd * g.giang.h, 'Đai móc')[0]; } }
  const nK = all.length, them2 = boDanh(all, 'doc'); for (const G of tk.doc) if (G.ok) thanhDam(G, tk, them2, G.sk === 'DD' ? 'Dầm dọc' : 'Dầm phụ', G.san.length * G.tags.length);
  const K = tongHop(all.slice(0, nK)), P = tongHop(all.slice(nK)), Ld = 2 * L2 - sec.CA[1] - sec.CB[1], bt = { dam: inp.tang * sec.DN[0] * (sec.DN[1] - inp.hs) * Ld / 1e9, cot: kq.sd.Z.at(-1) * 1000 * (2 * sec.CA[0] * sec.CA[1] + sec.CB[0] * sec.CB[1]) / 1e9 };
  return { ...K, bt, doc: P };
}
