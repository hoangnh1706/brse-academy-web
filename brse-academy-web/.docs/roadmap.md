---

### 3. `roadmap.md`
*(File này bám sát lộ trình 5 giai đoạn MoSCoW mà chúng ta đã vạch ra, giúp AI tập trung làm đúng MVP, không "ôm đồm" code lầm sang tính năng chưa cần thiết).*

```markdown
# 🗺️ FRONTEND ROADMAP (MoSCoW & 5 Phases)

---

## 🟢 Giai đoạn 0: Setup & Chuẩn bị (Hiện tại)
- [x] Khởi tạo Next.js + TypeScript + Tailwind.
- [x] Thiết lập cấu trúc `.docs/` và quy tắc theo dõi cho AI.
- [ ] Setup các component UI nền tảng (Design System cơ bản).
- [ ] Cấu hình API Client và quản lý biến môi trường (`NEXT_PUBLIC_API_URL`).

---

## 🟢 Giai đoạn 1: MVP Core (6 - 10 tuần)
*Mục tiêu: Học viên đăng ký được, học từ vựng N5/TOEIC, làm flashcard và quiz.*

- **Module 1 (Auth):**
  - [ ] Màn hình Login / Register (JWT Auth).
  - [ ] Middleware bảo vệ các route private (Dashboard, Học tập).
- **Module 2 (Dashboard cơ bản):**
  - [ ] Hiển thị tiến độ học tập, số từ đã thuộc, Streak liên tiếp.
- **Module 5 (Vocabulary):**
  - [ ] Danh sách từ vựng theo bài học.
  - [ ] Thanh tìm kiếm (Hỗ trợ tìm Kanji, Hiragana, Romaji, Nghĩa Việt).
- **Module 12 (Flashcards - Linh hồn MVP):**
  - [ ] UI thẻ Flashcard lật mặt trước/sau (Animation mượt mà).
  - [ ] Nút đánh giá SM-2 (Khó / Nhớ / Dễ) gửi dữ liệu thời gian ôn tập lên Backend.
- **Module 13 (Quizzes):**
  - [ ] Màn hình làm trắc nghiệm (Multiple Choice) & Điền từ (Fill in the blank).
  - [ ] Trang kết quả Quiz & điểm số.

---

## 🟡 Giai đoạn 2: Khác biệt hoá BrSE Content & AI (8 - 12 tuần)
*Mục tiêu: Đưa "Vũ khí bí mật" BrSE Training và AI Assistant vào app.*

- **Module 17 (BrSE Training - USP):**
  - [ ] UI trình đọc tài liệu đặc tả (Spec Reader) song ngữ Nhật - Việt - Anh.
  - [ ] Highlight từ vựng IT chuyên ngành ngay trong bài đọc Spec.
  - [ ] Mẫu Email Business (Xin nghỉ, Báo cáo tiến độ, Hỏi requirement).
- **Module 14 (AI Learning Assistant):**
  - [ ] Chatbot UI (Bong bóng chat góc màn hình hoặc sidebar lật mở).
  - [ ] Tính năng "Giải thích câu này bằng AI" khi bôi đen một câu trong bài Spec.
- **Module 6 & 7 (Grammar & Reading):**
  - [ ] UI danh sách ngữ pháp cơ bản và bài đọc hiểu IT.

---

## 🟠 Giai đoạn 3: Kỹ năng chủ động (Listening, Speaking, Writing)
- **Module 8 (Listening):** Audio player + Transcript + Speed control.
- **Module 9 (Speaking):** Tích hợp nút Ghi âm từ trình duyệt $\rightarrow$ gửi lên Whisper API chấm phát âm.
- **Module 10 (Writing):** UI khung viết email/bản tóm tắt $\rightarrow$ AI chấm điểm và sửa lỗi văn phong.

---

## 🔴 Giai đoạn 4 & 5: Gamification, Community & Scale
- **Gamification:** Thanh XP, Huy hiệu (Badges), Bảng xếp hạng (Leaderboard).
- **Community:** Thảo luận, Hỏi đáp dưới mỗi từ vựng/bài học.
- **Mobile App:** Chuyển đổi sang React Native (Khi Web đã có lượng user ổn định).