# Nghe hiểu N3

Trang `/learn/listen` dùng bản thu gốc và các trang scan trong giáo trình Mimi Kara Oboeru. Mục `?quick=1` giữ bài luyện nhanh N5–N1 của lộ trình cũ.

## Chuẩn bị dữ liệu trên máy mới

Cần Python 3.9 trở lên và `pdftoppm` của Poppler trong PATH. Chạy từ `Frontend/brse-academy-web` bằng lệnh sau.

```sh
python scripts/prepare-listening.py
```

Đầu vào mặc định là `document/N3/nghe` tại gốc dự án, gồm `CD1.zip`, `CD2.zip` và `N3-mimi kara oboeru nghe.pdf`. Biến `LISTENING_N3_SOURCE` cho phép chỉ định thư mục khác chứa cùng bộ tài liệu. Lệnh kiểm tra và giải nén 90 MP3, kết xuất 168 trang JPG, rồi ghi thời lượng vào `times.json`.

Thư mục `private/listening` không đưa vào Git. Máy chủ cần đọc được thư mục này, hoặc một bản sao có đường dẫn tuyệt đối trong `LISTENING_N3_DIR`. Nút mở PDF cần có bản PDF trong thư mục nguồn. Không chuyển dữ liệu riêng vào `public`. API kiểm tra phiên đăng nhập trước khi trả dữ liệu.

## Cấu trúc bài học

- `course.ts` liên kết số CD, bản thu, trang bài tập, lời thoại và đáp án. Bộ ba [trang, đầu, cuối] dùng số trang vật lý trong PDF và vị trí phần trăm theo chiều cao trang.
- Đáp án CD1 lấy từ các trang tổng kết và phụ lục. CD2 dùng bảng đáp án ở trang 168. Mỗi đề có 27 bản thu, gồm 5 hướng dẫn và 22 câu hỏi. Lời giải thích trong `explanations.ts` do BrSEgo biên soạn dựa trên lời thoại.
- Điểm, bài đã nghe, câu trả lời và vị trí phát lưu trong trình duyệt theo tài khoản. Điểm kinh nghiệm được gửi qua cơ chế chung của BrSEgo khi chấm bài lần đầu.
