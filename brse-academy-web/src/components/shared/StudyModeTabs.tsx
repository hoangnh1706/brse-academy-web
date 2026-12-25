"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslation } from "@/i18n/locale";

export interface StudyModeTab {
  href: string;
  label: string;
}

export const FLASHCARD_TABS: StudyModeTab[] = [
  { href: "/learn/cards", label: "Thẻ cá nhân" },
  { href: "/study/flashcards", label: "Flashcards IT" },
];

export const QUIZ_TABS: StudyModeTab[] = [
  { href: "/learn/quiz", label: "Quiz theo cấp" },
  { href: "/study/quiz", label: "Kiểm tra nhanh" },
  { href: "/quiz", label: "Quiz đến hạn" },
];

export function StudyModeTabs({ items }: { items: StudyModeTab[] }) {
  const pathname = usePathname();
  const tr = useTranslation();

  return (
    <div className="academy" style={{ paddingBottom: 0 }}>
      <div className="row" role="tablist" style={{ marginBottom: "1.1rem" }}>
        {items.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              role="tab"
              aria-selected={isActive}
              className={isActive ? "selected" : "chip"}
            >
              {tr(item.label)}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
