# 🤖 AI CHANGELOG & TRACKING LEDGER — FRONTEND (`brse-academy-web`)

> **CHỈ THỊ BẮT BUỘC DÀNH CHO AI (AI INSTRUCTIONS):**
> - Trước khi kết thúc một task hoặc một buổi code, AI BẮT BUỘC phải mở file này và ghi lại log vào phần trên cùng (Latest first).
> - KHÔNG ĐƯỢC xóa lịch sử cũ.
> - Ghi rõ định dạng: Ngày tháng, Module tác động, Chi tiết thay đổi, và Bước tiếp theo.

---

## [2026-07-13] - AI Sidebar Integration & Type Fixes
- **AI Model / Author:** Antigravity (Gemini 3.1 Pro)
- **Module/Feature:** AI Assistant Sidebar & Type Safety
- **Changes:**
  - Xác nhận hoàn tất **Task 9.4**: Giao diện Sidebar Chatbot AI đã được code sẵn trong `SpecReader` (`page.tsx`), kết nối hoàn hảo với API `/ai/explain-spec` của backend. Dữ liệu JSON trả về (nghĩa VN, EN, romaji, ngữ cảnh) được render đẹp mắt và có nút lưu trực tiếp vào Flashcard.
  - Sửa lỗi TypeScript (Build Error): Cập nhật type `HarnessQuiz`, bổ sung thuộc tính `language: "JA"` cho mock data của Vocab.
  - Khắc phục lỗi `devIndicators` trong `next.config.ts` để dự án có thể build production thành công.
- **Next Steps / Notes:**
  - Yêu cầu người dùng tự cung cấp `GEMINI_API_KEY` phía backend để trải nghiệm sức mạnh thực sự của tính năng AI giải thích Spec. Mọi tính năng Phase 1 và 2 đều đã hoàn chỉnh.

## [2026-07-12] - Harnessing Engineering Phase 1: UX Transitions
- **AI Model / Author:** Antigravity (Gemini 3.1 Pro)
- **Module/Feature:** Frontend Core (App Router)
- **Changes:**
  - Triển khai **Harnessing UX**: Thêm file `src/app/template.tsx` sử dụng Framer Motion để tạo hiệu ứng luân chuyển linh hoạt (blur & fade) giữa mọi màn hình ứng dụng (Landing, Auth, Dashboard, Vocab).
- **Next Steps:** Tiến hành Phase 2 (Feature Harnessing) - Kết nối luồng học tập giữa Spec Reader -> Vocab -> Quiz.

---## [2026-07-12] - Implement Vocabulary & Flashcard UI (Tasks 4.1-4.4, 5.1-5.3)
- **AI Model / Author:** Antigravity (Gemini 3.1 Pro)
- **Module/Feature:** Vocabulary & Spaced Repetition (Frontend)
- **Changes:**
  - Hoàn tất **Task 4.1 - 4.4**: Định nghĩa Interface `Vocab`, mock `vocabService.ts`, và thiết kế `VocabCard.tsx` hiển thị danh sách từ vựng/thuật ngữ IT. Tạo trang danh sách tại `/vocab`.
  - Hoàn tất **Task 5.1**: Vẽ thành công Thẻ Flashcard lật 3D (`Flashcard3D.tsx`) với các hiệu ứng CSS thuần túy cực mượt (rotateY, preserve-3d) mang đậm phong cách Gamification.
  - Hoàn tất **Task 5.2 & 5.3**: Xây dựng màn hình `FlashcardStudyRoom` tại `/study/flashcards` với thanh Progress Bar, lắng nghe sự kiện phím tắt (`Space` lật, `1,2,3` đánh giá) và giao diện kết thúc màn chơi cực cháy.
- **Next Steps / Notes:**
  - Chuyển sang xử lý API Backend (SM-2 Algorithm) và liên kết dữ liệu thực tế.

## [2026-07-12] - Implement Module 1: Authentication (Tasks 3.1 - 3.5)
- **AI Model / Author:** Antigravity (Gemini 3.1 Pro)
- **Module/Feature:** Module 1 (Auth)
- **Changes:**
  - Hoàn tất **Task 3.1**: Định nghĩa interfaces `User`, `AuthResponse`, `LoginDto`, `RegisterDto` trong `src/types/auth.ts`.
  - Hoàn tất **Task 3.2**: Xây dựng `authService.ts` chứa mock API call cho `login` và `register` (giả lập delay 1s) trả về token và thông tin user để dùng tạm cho MVP phase 1.
  - Hoàn tất **Task 3.3**: Cấu hình global state với `useAuthStore.ts` (Zustand) và middleware `persist` để lưu session vào `localStorage`.
  - Hoàn tất **Task 3.4 & 3.5**: Tạo layout riêng cho auth `(auth)/layout.tsx` (căn giữa màn hình hiện đại) và hoàn thành các trang Đăng nhập (`/login`) & Đăng ký (`/register`). Form có loading state và tự động push sang `/dashboard` sau khi Auth thành công.
- **Next Steps / Notes:**
  - Chuyển sang Module 5: Vocabulary (Tasks 4.1 - 4.4).

## [2026-07-12] - Layout Architecture & Gamification Navigation (Tasks 2.3, 2.4)
- **AI Model / Author:** Antigravity (Gemini 3.1 Pro)
- **Module/Feature:** UI / Layout Navigation
- **Changes:**
  - Hoàn tất **Task 2.3**: Xây dựng `Navbar.tsx` có chứa UI hiển thị Streak (Chuỗi ngày - icon Flame) và XP (Kinh nghiệm - icon Zap) theo chuẩn Gamification. Tích hợp `ThemeToggle` chuyển đổi Dark Mode.
  - Hoàn tất **Task 2.3**: Xây dựng `Sidebar.tsx` cố định bên trái (Desktop), có menu navigation đầy đủ (Dashboard, Từ vựng, Flashcards, Quiz, BrSE Training) với thiết kế sạch sẽ kiểu Notion + Duolingo.
  - Hoàn tất **Task 2.4**: Khởi tạo `MainLayout.tsx` kết hợp Navbar và Sidebar. Áp dụng ngay vào thư mục route `(dashboard)/layout.tsx` và tạo một trang `page.tsx` demo để hiển thị các UI component (Button, Input, Card).
- **Next Steps / Notes:**
  - Đã hoàn thành toàn bộ Phase 2 (Design System). Bước tiếp theo sẽ chuyển sang Module 1: Authentication (Tasks 3.1 - 3.5).

## [2026-07-12] - Design System & Base Components (Tasks 2.1, 2.2)
- **AI Model / Author:** Antigravity (Gemini 3.1 Pro)
- **Module/Feature:** UI & Design System
- **Changes:**
  - Hoàn tất **Task 2.1**: Thiết lập `ThemeProvider` (next-themes) và config `globals.css` để hỗ trợ Dark Mode mượt mà cho dân IT. Khai báo các gam màu Duolingo style (primary xanh lá, warning vàng, danger đỏ) bằng Tailwind v4 `@theme`.
  - Hoàn tất **Task 2.1**: Tạo component `Button.tsx` sử dụng `class-variance-authority` (cva), tích hợp các gamified variants (đổ bóng 3D, micro-animations ấn nút) và trạng thái loading.
  - Hoàn tất **Task 2.2**: Tạo component `Input.tsx` tiêu chuẩn có viền nét, hỗ trợ nhãn (`label`) và thông báo lỗi (`error`), dễ dàng tích hợp react-hook-form sau này.
- **Next Steps / Notes:**
  - Chuyển sang Task 2.3 và 2.4: Tạo các layout tổng thể như `Navbar.tsx`, `Sidebar.tsx` và `MainLayout.tsx`.

## [2026-07-12] - Implement Phase 1 Infrastructure & Setup (Tasks 1.1 - 1.4)
- **AI Model / Author:** Antigravity (Gemini 3.1 Pro)
- **Module/Feature:** Infrastructure & Setup
- **Changes:**
  - Hoàn tất **Task 1.1**: Tạo `.env.local` và `.env.example` với biến `NEXT_PUBLIC_API_URL=http://localhost:3000`.
  - Hoàn tất **Task 1.2**: Cài đặt các thư viện `axios`, `zustand`, `lucide-react`, `clsx`, `tailwind-merge`.
  - Hoàn tất **Task 1.3**: Đảm bảo và tạo đầy đủ cấu trúc thư mục con trong `src/` (`components`, `features`, `services`, `store`, `types`).
  - Hoàn tất **Task 1.4**: Cấu hình file `src/services/apiClient.ts` sử dụng axios interceptors (tự động nhét token vào header và xử lý lỗi global).
- **Next Steps / Notes:**
  - Tiếp tục với phần "2. Design System & Shared Components" (Task 2.1, 2.2...) xây dựng `Button.tsx`, `Input.tsx`.

## [2026-07-12] - Initialize Project Structure & Documentation
- **AI Model / Author:** Initial Setup
- **Module/Feature:** Setup & Architecture
- **Changes:**
  - Khởi tạo cấu trúc dự án Next.js (App Router) + TypeScript + Tailwind CSS.
  - Setup thư mục theo chuẩn Feature-based (nhóm theo tính năng: `auth`, `vocab`, `flashcards`, `quizzes`).
  - Thiết lập cấu trúc thư mục tracking `.docs/` cho AI và dev.
  - Cấu hình file `.env.example` với biến `NEXT_PUBLIC_API_URL` chuẩn bị kết nối Backend Render.
- **Next Steps / Notes:**
  - Setup UI components cơ bản (Button, Input, Layout) bằng Tailwind.
  - Xây dựng màn hình Login/Register (Module 1).