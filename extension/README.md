# Extension Chrome: Tính lãi 1688 · Taobao · Tmall

Mở một trang sản phẩm trên 1688, Taobao hoặc Tmall, góc phải dưới sẽ có khung **Tính lãi**:

- Đọc **giá** (tệ; 1688 lấy giá bậc đầu và hiện các bậc giá theo số lượng), **số đã bán**, **tỷ lệ mua lại** (回头率) và **thông số** sản phẩm.
- **Dịch** tên và thông số sang tiếng Việt, kèm link tìm sản phẩm tương tự trên Shopee, Lazada để so giá bán ở Việt Nam.
- **Tính lãi ngay trên trang** bằng đúng công thức của trang [Tính lãi hàng Trung Quốc](https://tools.anhdq1102.workers.dev/#tinh-lai): giá vốn về tay, lãi, biên lãi, giá hoà vốn, giá để đạt biên mong muốn. Giá nhập điền sẵn từ trang; cân nặng điền sẵn nếu thông số có ghi (重量, 毛重…).

Giá bán ở Việt Nam để trống cho tới khi bạn nhập, vì mỗi sản phẩm một giá. Ô viền vàng nét đứt là số ví dụ (trang không ghi cân nặng, kích thước…), nên sửa cho đúng sản phẩm. Nếu thông số chưa hiện, bấm tab 参数信息 trên trang: khung tự đọc lại.

Bấm biểu tượng extension trên thanh công cụ để **dịch từ khoá tiếng Việt sang tiếng Trung** và mở trang tìm kiếm 1688, Taobao, Tmall.

## Cài trên Windows (Chrome)

1. Tải file zip của extension rồi giải nén ra một thư mục cố định (ví dụ `Documents\tinh-lai-extension`). Đừng xoá thư mục này sau khi cài, Chrome chạy extension từ đó.
2. Mở Chrome, gõ `chrome://extensions` vào thanh địa chỉ.
3. Bật **Chế độ dành cho nhà phát triển** (Developer mode) ở góc trên bên phải.
4. Bấm **Tải tiện ích đã giải nén** (Load unpacked) và chọn thư mục có file `manifest.json`.
5. Bấm biểu tượng mảnh ghép trên thanh công cụ, ghim extension **Tính lãi** cho dễ bấm.
6. Vào **Cài đặt** của extension (bấm chuột phải vào biểu tượng → Tuỳ chọn) để điền tỷ giá, phí đặt hàng hộ, cước mà đơn vị đặt hàng hộ báo cho bạn. Số điền sẵn chỉ là ví dụ.

Cập nhật bản mới: giải nén đè lên thư mục cũ, rồi bấm nút tải lại (↻) của extension trong `chrome://extensions`.

## Dịch

- Mặc định dùng bộ dịch có sẵn trong Chrome (chạy trên máy, cần Chrome 138 trở lên). Lần đầu, Chrome cần tải gói dịch Trung → Việt, nên bạn bấm nút **Dịch sang tiếng Việt** một lần.
- Nếu Chrome trên máy chưa dịch được cặp ngôn ngữ này, extension dùng Google Dịch. Chỉ tên, thông số sản phẩm và từ khoá bạn gõ được gửi đi. Có thể tắt Google Dịch trong Cài đặt.

## Dữ liệu lưu ở đâu

- Phí chung (tỷ giá, cước, phí sàn…): `chrome.storage.sync`, theo tài khoản Chrome.
- Số sửa riêng từng sản phẩm (giá bán, cân nặng, số lượng…) và bản dịch: `chrome.storage.local`, chỉ trên máy này.

## Cho người sửa code

- Công thức nằm ở `tools/tinh-lai-calc.js` (dùng cho trang web). `extension/lib/tinh-lai-calc.js` là bản copy y nguyên. Sửa công thức ở `tools/`, rồi chạy `node extension/scripts/sync-calc.mjs` để copy sang. `--check` để kiểm tra hai file còn giống nhau.
- `content/extract.js`: đọc dữ liệu sản phẩm (hàm thuần, test được bằng Node). Đọc theo 3 nguồn: JSON trang để trong biến JavaScript (`content/page-data.js` chuyển sang), chữ trên trang, và phần tử HTML. Sàn hay đổi giao diện, nên khi một số không còn đọc được, sửa ở đây.
- `content/app.js`: khung trên trang (Shadow DOM, không ảnh hưởng CSS của trang).
- Test: cài `jsdom` ở một thư mục bất kỳ, đứng ở thư mục đó rồi chạy `node <repo>/extension/tests/extract.test.mjs` và `panel.test.mjs`. Trang trong `tests/fixtures.mjs` là trang giả lập, không phải HTML thật của sàn.
- Hướng mở cho AI phân tích: `extractProduct()` trả về một object sản phẩm (tên, giá, bậc giá, đã bán, tỷ lệ mua lại, thông số) và `calc()` trả về các con số lãi; phần AI có thể nhận hai object này.
