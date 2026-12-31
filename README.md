# Việt Bắc 1947 – Bảo tàng số

Bảo tàng 3D trên trình duyệt về chiến dịch Việt Bắc thu – đông 1947: sảnh đón, sáu phòng trưng bày, 41 mục thuyết minh có nguồn và sa bàn diễn biến trên địa hình thật.

## Xem trên máy

```
npm start
```

Mở http://localhost:5190. Mở thẳng `index.html` bằng cách bấm đúp sẽ không chạy vì trình duyệt chặn module từ tệp cục bộ.

## Deploy

Trang tĩnh, không cần build: đưa nguyên thư mục gốc lên GitHub Pages, Netlify, Vercel hoặc Cloudflare Pages. Với GitHub Pages: Settings → Pages → Deploy from a branch → `main`, `/ (root)`.

## Sửa nội dung

| Muốn đổi | Sửa ở |
|---|---|
| Chữ thuyết minh, nguồn | `data/content.json` |
| Mặt bằng, vị trí hiện vật, màu tường | `js/plan.js`, rồi chạy `npm install` và `npm run bake` |
| Mô hình hiện vật | `js/models.js`, rồi `npm run bake` |
| Ảnh, chú thích ảnh | `assets/photos/` và `data/photos.json`, rồi `npm run bake` |
| Sa bàn | `js/sandtable.js` |

`npm test` kiểm tra mọi điểm trưng bày đều đi tới được. Số liệu các nguồn ghi khác nhau: xem `docs/NOI-DUNG.md`. Bản demo ban đầu ở `reference/demo-goc.html`.

Ảnh tư liệu lấy từ Wikimedia Commons; tác giả, giấy phép và link gốc của từng ảnh nằm trong `data/photos.json` và hiện dưới ảnh trong bảo tàng.

Địa hình: AWS Terrain Tiles. Đường, sông: © OpenStreetMap contributors. Thư viện: three.js (MIT). Phông: Be Vietnam Pro (OFL).
