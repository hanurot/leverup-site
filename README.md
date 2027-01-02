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
- Trong `data.js`, `"f"` là TÊN của file, `"name"` là tên để bạn phân biệt, không hiện trên web.
- Thêm `#talking-head`, `#marketing`, `#real-estate` hoặc `#clients` vào cuối link để mở thẳng một mục.

## Vision board (mục tiêu, manifest, nhật ký)

Trang https://leverup.site/visionboard/. Mục "Mục tiêu" (leverup.site/visionboard/#chuoi) nối các việc từ nhỏ đến lớn thành một chuỗi, tấm trên cùng là đích lớn nhất. Kho này chỉ chứa giao diện, không chứa nội dung bạn viết. Nội dung nằm ở ba nơi:

- Trên máy đang dùng: tự lưu, kèm nhiều bản chụp cũ.
- Trong kho GitHub riêng tư `leverup-data`, sau khi bật ở "Sao lưu và khôi phục" cuối trang. Mỗi lần sao lưu là một commit nên bản cũ nào cũng lấy lại được.
- File `.json` tự tải về từ cùng chỗ đó.

Mất máy hoặc xóa trình duyệt: mở trang trên máy mới, vào "Sao lưu và khôi phục", dán mã truy cập là dữ liệu về lại. Mất mã thì tạo mã khác cho kho `leverup-data`.

## Nhật ký ảnh

Trang https://leverup.site/nhatky/. Mỗi lần ghi là ảnh kèm một dòng chữ. Kho này là công khai nên chỉ chứa giao diện, không bao giờ để ảnh hay chữ của nhật ký ở đây. Nội dung nằm ở:

- Trên máy đang dùng (ảnh lưu cạnh dài tối đa 2560 px).
- Trong kho GitHub riêng tư `leverup-data`, thư mục `nhatky/`, sau khi bật ở "Sao lưu và khôi phục" cuối trang. Máy nào đã bật sao lưu cho Vision board thì nhật ký tự dùng chung mã đó.
- File `.json` tự tải về từ cùng chỗ đó, gồm cả ảnh.

"Xoá hẳn" gỡ ảnh khỏi nhật ký và khỏi thư mục, nhưng lịch sử commit của `leverup-data` vẫn còn bản cũ.

## Cần nhớ

Tên miền leverup.site mua ở Hostinger, hết hạn ngày 29/11/2027. Phải gia hạn trước ngày đó.
