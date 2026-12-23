// Khai triển thép thành từng loại thanh, đánh số hiệu và thống kê khối lượng cho một khung
import { fA } from './data.js';
import { neo } from './design.js';
const r10 = x => Math.round(x / 10) * 10;
export function vungDaiCot(tk, g, t, loai) { // các đoạn bố trí đai cột tầng t, cao độ tính từ mặt sàn dưới (mm)
  const H = tk.kq.sd.Hs[t - 1] * 1000, hd = tk.sec.DN[1], tren = Math.ceil(Math.max(tk.cot[loai].h, (H - hd) / 6, 450) / 50) * 50, duoi = Math.max(g.lap, tren);
  return [{ y0: 0, y1: duoi, s: g.s1 }, { y0: duoi, y1: H - hd - tren, s: g.s2 }, { y0: H - hd - tren, y1: H - hd, s: g.s1 }, { y0: H - hd, y1: H, s: g.s1, nut: 1 }].filter(z => z.y1 - z.y0 > 20);
}
const demDai = z => z.map(v => Math.max(1, Math.round((v.y1 - v.y0) / v.s)));
export function thongKe(tk) {
  const { inp, vl, sec, dam, cot, kq } = tk, rows = [], so = new Map(), cd = inp.cd, cc = inp.cc, hA = sec.CA[1], hB = sec.CB[1], L2 = inp.L2 * 1000;
  const them = (ck, hinh, d, dai, n, mo) => { const L = Math.ceil(dai / 50 - 1e-6) * 50, key = `${ck}|${hinh.k}|${d}|${L}|${hinh.a?.map(x => Math.round(x / 50))}`; let r = so.get(key); if (!r) { r = { so: rows.length + 1, ck, hinh, d, L, n: 0, mo }; rows.push(r); so.set(key, r); } r.n += n; return r.so; };
  for (const D of dam) { if (!D.ok) continue; const { b, h } = D; D.sh = {}; const moc = d => Math.max(neo(d, vl) - (hA - cc), 15 * d), ck = 'Dầm';
    { const d = D.d1, tg = 2 * L2 + hA - 2 * cc, k = moc(d), noi = Math.max(0, Math.ceil((tg + 2 * k) / 11700) - 1); D.noi = noi; D.sh.suot = them(ck, { k: 'U', a: [k, tg, k] }, d, tg + 2 * k + noi * neo(d, vl, 1.2), 2, 'Thép trên chạy suốt' + (noi ? ` (kể ${noi} mối nối)` : '')); }
    for (const g of ['A', 'C']) { const [n, d] = D.tren[g].g[1] || [0]; if (n) { const t = D.catThep[g].L + hA - cc, k = moc(d); D.sh[g] = them(ck, { k: 'L', a: [k, t] }, d, t + k, n, `Tăng cường gối biên`); } }
    { const [n, d] = D.tren.B.g[1] || [0]; if (n) { const t = D.catThep.Bt.L + hB + D.catThep.Bp.L; D.sh.B = them(ck, { k: 'I', a: [t] }, d, t, n, 'Tăng cường gối giữa'); } }
    D.sh.duoi = {}; for (const s of ['AB', 'BC']) D.sh.duoi[s] = D.duoi[s].g.map(([n, d]) => { const la = neo(d, vl), t = D.cat[s].Ln + hA - cc + Math.min(hB - cc, la), k = la > hA - cc ? Math.max(la - (hA - cc), 10 * d) : 0; return them(ck, k ? { k: 'L', a: [k, t] } : { k: 'I', a: [t] }, d, t + k, n, 'Thép dưới'); });
    if (h >= 700) D.sh.gia = them(ck, { k: 'I', a: [D.cat.AB.Ln + 300] }, 12, D.cat.AB.Ln + 300, 4 * Math.floor((h - 100) / 400), 'Cốt giá');
    D.sh.dai = {}; for (const s of ['AB', 'BC']) { const c = D.cat[s]; c.nd = 2 * (Math.floor(c.a1 / c.goi.s) + 1); c.ng = Math.max(0, Math.ceil((c.Ln - 2 * c.a1) / c.giua.s) - 1); const w = b - 2 * cd, t = h - 2 * cd, dd = c.goi.dd; D.sh.dai[s] = them('Dầm', { k: 'O', a: [w, t] }, dd, 2 * (w + t) + 20 * dd, c.nd + c.ng + (s === 'BC' ? D.treo.n : 0), 'Đai dầm'); } }
  for (const [loai, C] of Object.entries(cot)) for (const g of C.nhom) { g.sh = {}; const { b, h } = C, dd = g.dd;
    for (const t of g.tangs) { const H = kq.sd.Hs[t - 1] * 1000, mai = t === inp.tang, k = mai ? Math.max(neo(g.p.d, vl) - (sec.DN[1] - cc), 10 * g.p.d) : 0, L = mai ? H - cc + k : H + g.lap; g.sh[t] = them('Cột', mai ? { k: 'L', a: [k, H - cc] } : { k: 'I', a: [L] }, g.p.d, L, g.p.n * C.cots.length, `Thép dọc cột ${loai === 'B' ? 'trục B' : 'trục A, C'}, tầng ${t}`);
      const z = vungDaiCot(tk, g, t, loai), nd = demDai(z).reduce((s, x) => s + x, 0) * C.cots.length, w = b - 2 * cc, v = h - 2 * cc; g.shd = them('Cột', { k: 'O', a: [w, v] }, dd, 2 * (w + v) + 20 * dd, nd, `Đai cột ${loai === 'B' ? 'trục B' : 'trục A, C'}`);
      if (g.giang.b) g.shb = them('Cột', { k: 'S', a: [w] }, dd, w + 20 * dd, nd * g.giang.b, 'Đai móc'); if (g.giang.h) g.shh = them('Cột', { k: 'S', a: [v] }, dd, v + 20 * dd, nd * g.giang.h, 'Đai móc'); } }
  for (const r of rows) { r.tong = r.n * r.L / 1000; r.kl = r.tong * fA(r.d) * 7850 / 1e6; }
  const theoD = {}; rows.forEach(r => { theoD[r.d] = (theoD[r.d] || 0) + r.kl; }); const tong = rows.reduce((s, r) => s + r.kl, 0);
  const Ld = 2 * L2 - hA - hB, bt = { dam: inp.tang * sec.DN[0] * (sec.DN[1] - inp.hs) * Ld / 1e9, cot: kq.sd.Z.at(-1) * 1000 * (2 * sec.CA[0] * sec.CA[1] + sec.CB[0] * sec.CB[1]) / 1e9 };
  return { rows, theoD, tong, bt };
}
