# 📋 CURRENT TODO LIST (MVP - Phase 1)

> **Hướng dẫn:** Đánh dấu `[x]` khi hoàn thành task. Khi ra lệnh cho AI, hãy bảo AI: *"Hãy làm task số [X] trong file TODO.md"*.

---

### 🔧 1. Hạ tầng & Cấu hình (Infrastructure & Setup)
- [ ] **Task 1.1:** Tạo file `.env.local` từ `.env.example`, khai báo `NEXT_PUBLIC_API_URL=http://localhost:3000` (cho dev) và URL Render (cho prod).
- [ ] **Task 1.2:** Cài đặt các thư viện cần thiết: `axios`, `zustand`, `lucide-react` (icon), `clsx`, `tailwind-merge`.
- [ ] **Task 1.3:** Tạo cấu trúc thư mục con trong `src/` (`components`, `features`, `services`, `store`, `types`).
- [ ] **Task 1.4:** Cấu hình file `src/services/apiClient.ts` (Tạo axios instance có interceptor tự động nhét token vào header).

---

### 🎨 2. Design System & Shared Components (UI Layout)
- [ ] **Task 2.1:** Tạo component `Button.tsx` (Có các state: primary, secondary, outline, loading).
- [ ] **Task 2.2:** Tạo component `Input.tsx` (Hỗ trợ label, error message).
- [ ] **Task 2.3:** Tạo `Navbar.tsx` và `Sidebar.tsx` (Menu điều hướng giữa Dashboard, Từ vựng, Flashcard, Quiz).
- [ ] **Task 2.4:** Tạo `MainLayout.tsx` bọc các trang dành cho user đã đăng nhập.

---

### 🔐 3. Module 1: Authentication (Register & Login)
- [ ] **Task 3.1:** Define TypeScript types cho User và Auth Response (`src/types/auth.ts`).
- [ ] **Task 3.2:** Viết API service `authService.ts` (gọi endpoint `/auth/login` và `/auth/register`).
- [ ] **Task 3.3:** Tạo Zustand store `useAuthStore.ts` để lưu trạng thái đăng nhập và thông tin user.
- [ ] **Task 3.4:** Xây dựng UI trang Login (`src/app/(auth)/login/page.tsx`).
- [ ] **Task 3.5:** Xây dựng UI trang Register (`src/app/(auth)/register/page.tsx`).

---

### 📚 4. Module 5: Vocabulary (Từ vựng)
- [ ] **Task 4.1:** Define types cho Vocab (`id`, `kanji`, `hiragana`, `meaning`, `example`, `lesson_id`).
- [ ] **Task 4.2:** Viết service `vocabService.ts` (lấy danh sách từ vựng theo bài, tìm kiếm từ vựng).
- [ ] **Task 4.3:** Tạo UI trang Danh sách từ vựng (`src/app/(dashboard)/vocab/page.tsx`) kèm thanh Search.
- [ ] **Task 4.4:** Tạo component `VocabCard.tsx` hiển thị chi tiết 1 từ vựng.

---

### 🃏 5. Module 12: Spaced Repetition Flashcards (Linh hồn app)
- [ ] **Task 5.1:** Tạo component `Flashcard.tsx` có hiệu ứng lật CSS 3D (Mặt trước: Kanji/Thuật ngữ $\rightarrow$ Mặt sau: Hiragana + Nghĩa + Ví dụ IT).
- [ ] **Task 5.2:** Xây dựng thanh điều khiển SM-2 (3 nút: `Khó - Nhớ - Dễ`).
- [ ] **Task 5.3:** Viết logic xử lý khi bấm nút $\rightarrow$ gọi API gửi kết quả đánh giá lên Backend để tính ngày ôn tiếp theo.