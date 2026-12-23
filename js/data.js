// Số liệu tra bảng: đề bài, vật liệu, gió
export const DE = {
  A: { ten: 'Nhịp chính L₁ (m)', key: 'L1', v: [6.8, 6.9, 7.0, 7.1, 7.2, 7.3, 7.4, 7.5] },
  B: { ten: 'Nhịp phụ L₂ (m)', key: 'L2', v: [5.5, 5.6, 5.7, 5.8, 5.9, 6.0, 6.1, 6.2] },
  C: { ten: 'Chiều cao tầng 1, H₁ (m)', key: 'H1', v: [3.5, 3.6, 3.7, 3.8, 3.9, 4.0, 4.1, 4.2] },
  D: { ten: 'Chiều cao tầng điển hình, H₂ (m)', key: 'H2', v: [3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9, 4.0] },
};
// Mã đề theo nhóm (A, B, C, D) trong phiếu giao đề
export const NHOM = ['3513', '7717', '7634', '7788', '5113', '4755', '3376', '5387', '6822', '1865',
  '5811', '3137', '3184', '3824', '4266', '6423', '1285', '7433', '6448', '5681'];

// TCVN 5574:2018 – bê tông nặng (MPa)
export const BETONG = {
  B20: { Rb: 11.5, Rbt: 0.9, Eb: 27500 }, B25: { Rb: 14.5, Rbt: 1.05, Eb: 30000 },
  B30: { Rb: 17, Rbt: 1.15, Eb: 32500 }, B35: { Rb: 19.5, Rbt: 1.3, Eb: 34500 },
};
export const THEP = {
  'CB300-V': { Rs: 260, Rsc: 260, Rsw: 210 }, 'CB400-V': { Rs: 350, Rsc: 350, Rsw: 280 },
  'CB500-V': { Rs: 435, Rsc: 400, Rsw: 300 },
};
export const THEPDAI = { 'CB240-T': { Rsw: 170 }, 'CB300-T': { Rsw: 210 } };
export const ES = 200000;

// TCVN 2737:2023 – gió
export const W0 = { I: 0.65, II: 0.95, III: 1.25, IV: 1.55, V: 1.85 };
export const DIAHINH = {
  A: { zg: 213.36, zmin: 2.13, a: 11.5, kmax: 1.99, mo: 'trống trải (ven biển, đồng trống)' },
  B: { zg: 274.32, zmin: 4.57, a: 9.5, kmax: 1.97, mo: 'tương đối trống trải (ngoại ô, thị trấn)' },
  C: { zg: 365.76, zmin: 9.14, a: 7.0, kmax: 1.98, mo: 'bị che chắn mạnh (trong thành phố)' },
};

export const MACDINH = {
  L1: 7.4, L2: 6.1, H1: 3.7, H2: 3.8, tang: 4, buoc: 5, hl: 1.5, nen: 0.5, chon: 0.5, truc: 3,
  bt: 'B25', thep: 'CB400-V', dai: 'CB300-T', gb: 1.0, vung: 'I', dh: 'B', diadiem: '',
  hs: 120, tudong: true,
  sec: { DN: [220, 650], DD: [220, 650], DP: [220, 500], CA: [300, 400], CB: [400, 550] },
  pPhong: 2.0, pHl: 3.0, pMai: 0.3, gp: 1.3,
  lopSan: [['Gạch ceramic', 10, 20, 1.2], ['Vữa lót', 25, 18, 1.3], ['Vữa trát trần', 15, 18, 1.3], ['Trần thạch cao và đường ống', 0, 0.3, 1.2]],
  lopMai: [['Gạch lá nem', 10, 18, 1.2], ['Vữa chống thấm', 10, 18, 1.3], ['Vữa tạo dốc, lót', 30, 18, 1.3], ['Vữa trát trần', 15, 18, 1.3]],
  tuong: 220, cua: 0.85, tuongHl: true, kd: 1.0, kx: 0.1, mu: 0.7, cd: 25, cc: 30, mumin: 1.0, cong: true, noi: 1.2,
};
export const DK = [16, 18, 20, 22, 25, 28];
export const fA = d => Math.PI * d * d / 4;
