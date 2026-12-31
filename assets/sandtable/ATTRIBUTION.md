# Nguồn dữ liệu sa bàn

Tạo lại bằng `node tools/build-terrain.mjs`.

| Tệp | Nguồn | Giấy phép / ghi nguồn |
|---|---|---|
| `height.bin`, bóng địa hình trong `relief.webp` | [Terrain Tiles trên AWS Open Data](https://registry.opendata.aws/terrain-tiles/) (Mapzen/Tilezen, định dạng Terrarium, zoom 10) | Dữ liệu mở, cần ghi nguồn: SRTM và GMTED2010 (U.S. Geological Survey), ETOPO1 (NOAA). Danh sách đầy đủ: https://github.com/tilezen/joerd/blob/master/docs/attribution.md |
| Sông, đường, biên giới trong `relief.webp`; tuyến trong `map.json` | [OpenStreetMap](https://www.openstreetmap.org/copyright), lấy qua Overpass API | © OpenStreetMap contributors, ODbL 1.0 |

Chiều cao địa hình được phóng đại 6,8 lần so với chiều ngang. Đường vẽ theo tuyến Quốc lộ 1, 2, 3, 4A, 34B, 37 hiện nay, gần với các đường số 1, 2, 3, 4 năm 1947 nhưng không trùng từng khúc. Mũi tên xanh bám đường và sông; mũi tên đỏ và cánh dù chỉ mang tính tượng trưng, không phải vị trí đơn vị chính xác. Khoan Bộ, Đài Thị đặt gần đúng theo mô tả vị trí.

# Nguồn sự kiện trong lời thuyết minh

- Nhân Dân, "Chiến dịch Việt Bắc thu đông năm 1947" (Viện Lịch sử quân sự): https://special.nhandan.vn/chien-dich-viet-bac-thu-dong/index.html
- Nhân Dân, "Chiến thắng Việt Bắc Thu Đông 1947": https://nhandan.vn/chien-thang-viet-bac-thu-dong-1947-post591881.html
- Nhân Dân, "Kỷ niệm 60 năm Ngày chiến thắng Sông Lô": https://nhandan.vn/ocop/ky-niem-60-nam-ngay-chien-thang-song-lo-post445465.html
- Quân đội nhân dân, "Kết hợp lối đánh du kích và đánh tiêu diệt trong Chiến dịch Việt Bắc": https://www.qdnd.vn/quoc-phong-an-ninh/nghe-thuat-quan-su-vn/ket-hop-loi-danh-du-kich-va-danh-tieu-diet-trong-chien-dich-viet-bac-642588
- Bảo tàng Lịch sử Quốc gia: https://baotanglichsu.vn/vi/Articles/2002/68072/chien-thang-viet-bac-thu-djong-nam-1947-chien-luoc-djanh-nhanh-thang-nhanh-cua-thuc-dan-phap-bi-that-bai.html
- Tạp chí Quốc phòng toàn dân: http://tapchiqptd.vn/vi/an-pham-tap-chi-in/the-tran-chien-tranh-toan-dan-trong-chien-dich-viet-bac-thu-dong-1947/2573.html
- Báo Tuyên Quang, "Chiến thắng Khe Lau" (10/11/1947): https://baotuyenquang.com.vn/chien-thang-khe-lau-vang-mai-ban-hung-ca-203241.html

Số liệu thiệt hại của Pháp khác nhau giữa các nguồn. Sa bàn dùng số quen thuộc trong tài liệu học lịch sử phổ thông (hơn 6.000 quân, 16 máy bay, 11 tàu chiến và ca nô). Viện Lịch sử quân sự nêu hơn 7.200 quân, 18 máy bay, 54 tàu và ca nô. Ngày kết thúc cũng được ghi là 19, 20 hoặc 22/12/1947 tuỳ nguồn.
