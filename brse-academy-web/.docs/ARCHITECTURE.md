# 🏛️ FRONTEND ARCHITECTURE & GUIDELINES

Tài liệu này mô tả kiến trúc kỹ thuật, quy tắc đặt tên và hướng dẫn code cho Frontend của dự án **BrSE Academy**.

---

## 1. Công nghệ cốt lõi (Tech Stack)
- **Framework:** Next.js (Sử dụng **App Router** `src/app`).
- **Language:** TypeScript (Strict mode - Tuyệt đối không dùng type `any` trừ trường hợp bất khả kháng).
- **Styling:** Tailwind CSS + `clsx` / `tailwind-merge`.
- **State Management:** Zustand (Cho global state như Auth, User preferences) + React Context (Cho local complex state).
- **HTTP Client:** Axios (Được bọc trong `src/services/apiClient.ts` để tự động đính kèm JWT Token và xử lý lỗi CORS/401).

---

## 2. Cấu trúc thư mục (Directory Structure)
Dự án áp dụng mô hình **Feature-based**, tách biệt UI component dùng chung và business logic của từng module:

```text
src/
├── app/               # Next.js App Router (Chỉ chứa page.tsx, layout.tsx, routing)
├── components/        # UI Components
│   ├── ui/            # Dumb components (Button, Modal, Card - không chứa logic)
│   └── shared/        # Shared complex UI (Navbar, Sidebar, Footer)
├── features/          # Smart components & business logic chia theo Module SRS
│   ├── auth/          # Login, Register forms, Auth logic
│   ├── vocab/         # Vocabulary list, search bar, CRUD modals
│   ├── flashcard/     # Flashcard flip animation, SM-2 buttons (Easy/Good/Hard)
│   └── quiz/          # Quiz player, timer, score board
├── services/          # Các hàm gọi API (vocabService.ts, authService.ts)
├── store/             # Global Zustand stores (useAuthStore.ts)
└── types/             # TypeScript interfaces / DTOs