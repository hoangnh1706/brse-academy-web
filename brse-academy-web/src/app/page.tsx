import { Scene } from "@/components/Scene";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "BrSEgo | Học tiếng Nhật",
  description:
    "Luyện nói tiếng Nhật mỗi ngày với câu mẫu, thẻ từ và bài đọc dành cho người làm dự án.",
};

export default function HomePage() {
  return (
    <main
      style={{
        width: "100%",
        height: "100vh",
        margin: 0,
        padding: 0,
        overflow: "hidden",
        background: "#080808",
      }}
    >
      <Scene />
    </main>
  );
}
