# leverup-site

Trang https://leverup.site, chạy miễn phí trên GitHub Pages. Đẩy file lên nhánh `main` là web tự cập nhật sau 1 đến 2 phút.

## Sửa portfolio

Mở https://leverup.site/hanuredit-portfolio/edit/ và làm theo hướng dẫn trên màn hình. Không cần sửa code.

- Mã truy cập: GitHub > Settings > Developer settings > Personal access tokens > Fine-grained tokens. Chọn kho `leverup-site`, quyền `Contents: Read and write`. Mã bị lộ thì xóa ở đó rồi tạo mã khác.
- Sửa nhầm: trong trang sửa, mở mục "Các bản đã lưu", bấm "Lấy lại bản này" rồi "Lưu lên web".

## Nếu trang sửa không mở được

Mọi chữ và danh sách video nằm trong `hanuredit-portfolio/data.js`. Mở file đó trên GitHub, bấm biểu tượng bút chì, sửa phần chữ trong dấu ngoặc kép, rồi bấm Commit changes.

- Video: `hanuredit-portfolio/v/TÊN.mp4` (bản đầy đủ) và `TÊN-loop.mp4` (đoạn xem trước 5 giây, không tiếng).
- Ảnh bìa của video: `hanuredit-portfolio/img/TÊN.jpg`.
- Trong `data.js`, `"f"` là TÊN của file, `"name"` là tên hiện trên web.

## Cần nhớ

Tên miền leverup.site mua ở Hostinger, hết hạn ngày 29/11/2027. Phải gia hạn trước ngày đó.
