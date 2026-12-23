# Tính khung bê tông cốt thép

Trang web tính khung nhà bê tông cốt thép cho bài tập lớn Thiết kế công trình dân dụng và công nghiệp. Mọi phép tính chạy trong trình duyệt, không cần máy chủ hay phần mềm khác.

## Làm được gì

- Nhập số liệu theo bảng A, B, C, D của đề, số tầng, vùng gió, vật liệu.
- Lập tĩnh tải, hoạt tải, tải gió theo TCVN 2737:2023 và gắn lên khung.
- Giải khung không gian (sàn cứng trong mặt phẳng), chu kỳ dao động, 31 tổ hợp, biểu đồ M, Q, N.
- Tính cốt thép dầm và cột (nén lệch tâm xiên) theo TCVN 5574:2018, tự chọn tiết diện.
- Vẽ bản A1: khung, mặt cắt, nút, thống kê thép. Xuất DXF, SVG, PDF.
- Xuất thuyết minh có công thức và thay số.

## Đưa lên mạng

Settings > Pages > Source: Deploy from a branch, chọn `main` và `/ (root)`, bấm Save.

## Chạy trên máy

```
python -m http.server
```

Mở http://localhost:8000. Không mở trực tiếp file `index.html` vì trình duyệt chặn mô-đun.

## Kiểm tra

- `npm test`: cân bằng lực, công thức thiết kế, 20 đề theo nhóm, 21 tổ hợp số tầng và vùng gió.
- `tests/doi_chieu_pynite.py`: so nội lực toàn bộ thanh với PyNite. Với số liệu mặc định, mô men lệch không quá 0,04 kNm.

## Giới hạn

Chưa tính sàn, dầm dọc, dầm phụ, móng, vết nứt, độ võng, chuyển vị ngang và động đất. Ô thang và khu vệ sinh coi như sàn thường. Kết quả phục vụ học tập, cần người có chuyên môn duyệt trước khi dùng.

## Mã nguồn

| Tệp | Nội dung |
|---|---|
| `js/data.js` | Số liệu đề, vật liệu, gió |
| `js/engine.js` | Tải trọng, khung không gian, tổ hợp |
| `js/design.js` | Cốt thép dầm, cột |
| `js/thongke.js` | Thống kê thép |
| `js/sheet.js`, `js/draw.js` | Bản vẽ, xuất SVG và DXF |
| `js/report.js` | Thuyết minh |
| `js/app.js`, `js/view3d.js` | Giao diện |

Thư viện kèm theo: KaTeX (MIT), phông Barlow và STIX Two (SIL OFL).
