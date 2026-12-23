// Chạy: npm test. Kiểm tra bộ giải và các công thức thiết kế với giá trị tính độc lập
import { MACDINH, NHOM, DE, fA } from '../js/data.js';
import { phanTich, mqDam, nlCot, dayDam } from '../js/engine.js';
import { thietKe, vatLieu, uon, khaNangUon, khaNangCat, TuongTac, luoiCot, neo } from '../js/design.js';
import { thongKe } from '../js/thongke.js';
import { nl6 } from '../js/engine.js';
let sai = 0, dem = 0; const gan = (ten, a, b, e = 0.01) => { dem++; const ok = Math.abs(a - b) <= e * Math.max(1e-9, Math.abs(b)); if (!ok) sai++; console.log(`${ok ? 'ĐẠT ' : 'SAI '} ${ten}: ${a.toFixed(4)} so với ${b.toFixed(4)}`); }, dung = (ten, v) => { dem++; if (!v) sai++; console.log(`${v ? 'ĐẠT ' : 'SAI '} ${ten}`); };
const kq = phanTich(MACDINH, MACDINH.sec), { sd, R, tong, gio } = kq;
for (const t of ['TT', 'HT', 'HT1', 'HT2']) gan(`Phản lực đứng cân bằng tải ${t}`, sd.mem.reduce((s, m, i) => m.t === 'C' && m.f === 1 ? s + R[t].r[i][0] : s, 0), tong[t], 1e-8);
gan('Hoạt tải tổng bằng tay (kN)', tong.HT, 3 * 1.3 * 37 * (2 * 6.1 * 2 - 1.5 * 2 + 1.5 * 3) + 0.3 * 1.3 * 37 * 12.2, 0.002);
gan('Lực cắt đáy do gió Y', Math.abs(sd.mem.reduce((s, m, i) => m.t === 'C' && m.f === 1 ? s + R.GY.r[i][1] : s, 0)), tong.GY, 1e-8);
{ // cân bằng mô men tại nút A3 sàn 1: cột trên, cột dưới, dầm khung và xoắn của hai dầm dọc
  const g = t => R.TT.r[sd.id(t[0], t[1])], cot = nlCot(kq, sd.id('cotA3', 1), 'TT').dinh.My - nlCot(kq, sd.id('cotA3', 2), 'TT').chan.My, dam = g(['AB3', 1])[4], xoan = g(['At3', 1])[3] + g(['Ap2', 1])[9]; gan('Cân bằng mô men nút A3, có kể xoắn dầm dọc', cot, dam - Math.abs(xoan), 1e-6); }
gan('k(ze) địa hình B tại 10 m', 2.01 * (10 / 274.32) ** (2 / 9.5), 1.0, 0.005);
gan('Gió: hệ số c_E khi h/d = 15,1/12,2', gio.Y.cE, -0.5 - 0.2 * ((15.6 / 12.2 - 1) / 4), 0.01);
const vl = vatLieu(MACDINH), T = uon(349.2, 220, 650, 50, vl); gan('α_m ví dụ M = 349,2 kNm', T.am, 0.304, 0.005); gan('As ví dụ (tính tay)', T.As, (1 - Math.sqrt(1 - 2 * 349.2e6 / (14.5 * 220 * 600 ** 2))) * 14.5 * 220 * 600 / 350, 1e-6); gan('ξ_R với CB400-V', vl.xiR, 0.5333, 0.001);
gan('Khả năng cắt Ø8a150, h0 = 588 (kN)', khaNangCat(8, 150, 220, 588, vl).Q, 224.9, 0.002); gan('Neo Ø20 (mm)', neo(20, vl), 350 * 20 / 10.5, 0.02);
{ const b = 300, h = 400, p = luoiCot(b, h, 2, 3, 20, 30, 8), I = new TuongTac(b, h, p, 20, vl); gan('Nén đúng tâm (kN)', I.luc(0.3, 1e7)[0] / 1e3, (14.5 * b * h + 350 * 6 * fA(20)) / 1e3, 0.002);
  const p2 = luoiCot(b, h, 2, 2, 20, 30, 8), J = new TuongTac(b, h, p2, 20, vl), M = J.duong(0).at(-1)[1] / 1e6, As = 2 * fA(20), h0 = 352; gan('Uốn thuần theo mô hình biến dạng so với As·Rs·(h0 − a′)', M, As * 350 * (h0 - 48) / 1e6, 0.08);
  const N = 600e3, x = N / (14.5 * b), Mt = 14.5 * b * x * (h / 2 - x / 2) + As * 350 * (h0 - 48); gan('Nén uốn phẳng N = 600 kN so với khối ứng suất chữ nhật', J.duong(N).at(-1)[1] / 1e6, Mt / 1e6, 0.06); }
{ const o = dayDam(kq, 3, 1), i = o.findIndex(p => p.t === 'BH'); gan('Mô men liên tục qua dầm phụ hành lang', o.filter(p => p.t === 'BH').at(-1).v.TT[0], o.find(p => p.t === 'HC').v.TT[0], 0.01); }
{ // cân bằng mô men lật toàn nhà do gió Y và gió X: phản lực chân cột (6 thành phần) so với tải
  for (const [g, tr, k, lay] of [['GY', 'y', 'Y', r => r[1]], ['GX', 'x', 'X', r => r[2]]]) { let Mn = 0, M = 0; sd.mem.forEach((m, i) => { if (m.t !== 'C' || m.f !== 1) return; const r = R[g].r[i], n = sd.nodes[m.a]; Mn += r[0] * n[tr]; M += Math.abs(g === 'GY' ? r[5] : r[4]); }); const lat = gio[k].reduce((s2, o, i) => s2 + o.F * sd.Z[i + 1], 0); gan(`Mô men lật do gió ${k}`, Math.abs(Mn) + M, lat, 1e-6); } }
{ const i = sd.id('HC3', 1), m = sd.mem[i], a = nl6(kq, i, 'TT', 0), b = nl6(kq, i, 'TT', m.len); gan('Nội lực đầu thanh khớp phản lực nút (M)', b[2], -R.TT.r[i][10], 1e-6); gan('Nội lực đầu thanh khớp phản lực nút (Q)', b[1], -R.TT.r[i][8], 1e-6); gan('Xoắn không đổi dọc thanh', a[5], b[5], 1e-9); }
{ const r = thietKe(MACDINH), q = thongKe(r), co = new Set([...q.rows, ...q.doc.rows].map(x => x.so)), du = [...r.dn, ...r.doc].every(G => G.thanh.every(x => co.has(x.so))); dung('Mọi số hiệu trên bản vẽ có trong bảng thống kê', du); dung('Dầm dọc và dầm phụ đều đạt', r.doc.every(G => G.ok && !G.loi.length && G.nhip.every(n => n.thep.kn.M >= n.M && n.cat.goi.Q >= n.Q) && G.goi.every(g => g.thep.kn.M >= g.M))); dung('Mọi khung ngang và cột toàn nhà đều đạt', Object.keys(r.khungs).length === 3 && Object.values(r.khungs).every(o => o.dam.every(D => D.ok && !D.loi.length) && Object.values(o.cot).every(c => c.nhom.every(g => g.k <= 1))));
  console.log('  xoắn lớn nhất', Math.max(...Object.values(r.khungs).flatMap(o => o.dam.map(D => D.Tm))).toFixed(1), 'kNm dầm ngang;', Math.max(...r.doc.map(G => G.Tm)).toFixed(1), 'kNm dầm dọc'); }
let dat = 0; NHOM.forEach((m, k) => { const x = { ...MACDINH }; [...m].forEach((c, i) => { const d = Object.values(DE)[i]; x[d.key] = d.v[c - 1]; }); const r = thietKe(x), q = thongKe(r); if (!r.loi.length && q.tong > 0 && r.dam.every(D => D.ok && ['A', 'B', 'C'].every(g => D.tren[g].kn.M >= D.goi[g].M))) dat++; }); dung(`Cả ${NHOM.length} đề theo nhóm đều thiết kế đạt (${dat})`, dat === NHOM.length);
let tot = 0, tongTH = 0; for (const tang of [1, 2, 3, 5, 6, 7, 8]) for (const vung of ['I', 'III', 'V']) { tongTH++; const r = thietKe({ ...MACDINH, tang, vung }); if (!r.loi.length) tot++; else console.log('  chưa đạt', tang, vung, r.loi[0].mo); } dung(`Số tầng 1–8 với vùng gió I, III, V (${tot}/${tongTH})`, tot === tongTH);
console.log(`\n${dem - sai}/${dem} kiểm tra đạt`); process.exit(sai ? 1 : 0);
