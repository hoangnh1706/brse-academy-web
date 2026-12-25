"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  ClipboardList,
  Eye,
  EyeOff,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  ShieldCheck,
  Sun,
  Users,
} from "lucide-react";
import { useTheme } from "next-themes";
import { useAuthStore } from "@/store/useAuthStore";
import { OverviewTab } from "./OverviewTab";
import { UsersTab } from "./UsersTab";
import { ContentTab } from "./ContentTab";
import { SystemTab } from "./SystemTab";

type AdminSection = "overview" | "users" | "content" | "system";

const NAV_ITEMS: Array<{
  id: AdminSection;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ size?: number }>;
}> = [
  {
    id: "overview",
    label: "Tổng quan & Giữ chân",
    subtitle: "Retention D1/D7/D30, học viên tích cực & nhóm sắp rời bỏ",
    icon: LayoutDashboard,
  },
  {
    id: "users",
    label: "Quản lý người dùng",
    subtitle: "Bộ lọc, phân trang, hồ sơ học tập, thao tác nhanh & xuất CSV",
    icon: Users,
  },
  {
    id: "content",
    label: "Quản lý học liệu",
    subtitle: "Từ vựng, câu hỏi Quiz và tài liệu Spec IT",
    icon: BookOpen,
  },
  {
    id: "system",
    label: "Nhật ký & Hệ thống",
    subtitle: "Audit log thao tác quản trị, kết nối Database & cấu hình",
    icon: ClipboardList,
  },
];

export function AdminPortal() {
  const router = useRouter();
  const currentUser = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const { resolvedTheme, setTheme } = useTheme();

  const [tab, setTab] = useState<AdminSection>("overview");
  const [includeInternal, setIncludeInternal] = useState(false);
  const [pendingUserId, setPendingUserId] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const activeNav = NAV_ITEMS.find((n) => n.id === tab) ?? NAV_ITEMS[0];

  function handleLogout() {
    logout();
    router.replace("/login");
  }

  if (currentUser?.role !== "admin") {
    return (
      <div className="adm-access-denied">
        <div className="adm-access-card">
          <div className="adm-brand-mark" style={{ width: 52, height: 52 }}>
            <ShieldCheck size={26} />
          </div>
          <h1 style={{ fontSize: "1.35rem", fontWeight: 800, margin: 0 }}>
            Không có quyền truy cập Admin Console
          </h1>
          <p className="adm-muted" style={{ margin: 0 }}>
            Khu vực này chỉ dành cho tài khoản quản trị (<b>Admin</b>). Tài
            khoản hiện tại (<b>{currentUser?.email || "ẩn danh"}</b>) đang có
            vai trò Học viên.
          </p>
          <div className="row" style={{ gap: 10, justifyContent: "center" }}>
            <Link href="/dashboard" className="adm-btn adm-btn-primary">
              <ArrowLeft size={15} /> Về trang học tập
            </Link>
            <button
              type="button"
              className="adm-btn adm-btn-danger"
              onClick={handleLogout}
            >
              <LogOut size={15} /> Đăng xuất
            </button>
          </div>
        </div>
      </div>
    );
  }

  const avatarChar = (currentUser?.name || currentUser?.email || "A")
    .trim()
    .charAt(0)
    .toUpperCase();

  return (
    <div className="adm-shell">
      {/* Mobile backdrop */}
      <div
        className={`adm-backdrop-mobile ${mobileNavOpen ? "is-open" : ""}`}
        onClick={() => setMobileNavOpen(false)}
      />

      {/* Dedicated Dark-Navy Admin Sidebar */}
      <aside className={`adm-sidebar ${mobileNavOpen ? "is-open" : ""}`}>
        <div className="adm-brand">
          <div className="adm-brand-mark">
            <ShieldCheck size={20} />
          </div>
          <div className="adm-brand-text">
            <strong>BrSEgo</strong>
            <span>Admin Console</span>
          </div>
        </div>

        <nav className="adm-nav" aria-label="Điều hướng quản trị">
          <div className="adm-nav-group-label">Vận hành hệ thống</div>
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={`adm-nav-btn ${tab === id ? "is-active" : ""}`}
              onClick={() => {
                setTab(id);
                setMobileNavOpen(false);
              }}
            >
              <Icon size={17} />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="adm-sidebar-footer">
          <button
            type="button"
            className="adm-sidebar-link"
            onClick={() =>
              setTheme(resolvedTheme === "dark" ? "light" : "dark")
            }
          >
            {resolvedTheme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
            <span>
              {resolvedTheme === "dark" ? "Chế độ sáng" : "Chế độ tối"}
            </span>
          </button>
          <Link href="/dashboard" className="adm-sidebar-link">
            <ArrowLeft size={16} />
            <span>Trang học viên</span>
          </Link>
          <button
            type="button"
            className="adm-sidebar-link is-danger"
            onClick={handleLogout}
          >
            <LogOut size={16} />
            <span>Đăng xuất</span>
          </button>
        </div>
      </aside>

      {/* Main Executive Workspace */}
      <div className="adm-main">
        <header className="adm-topbar">
          <div className="adm-topbar-left">
            <button
              type="button"
              className="adm-mobile-menu-btn"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Mở menu quản trị"
            >
              <Menu size={18} />
            </button>
            <div className="adm-topbar-title">
              <small>BrSEgo Operations</small>
              <h1>{activeNav.label}</h1>
            </div>
          </div>

          <div className="adm-topbar-right">
            <button
              type="button"
              className={`adm-qa-toggle ${includeInternal ? "is-on" : ""}`}
              onClick={() => setIncludeInternal((prev) => !prev)}
              title="Bật/tắt thống kê các tài khoản được đánh dấu nội bộ / QA"
            >
              {includeInternal ? <Eye size={14} /> : <EyeOff size={14} />}
              <span>
                {includeInternal ? "Đang hiện TK QA" : "Đang ẩn TK QA"}
              </span>
            </button>

            <div className="adm-operator-pill">
              <span className="adm-operator-avatar">{avatarChar}</span>
              <span>{currentUser?.name || currentUser?.email}</span>
            </div>
          </div>
        </header>

        <main className="adm-content">
          {tab === "overview" && (
            <OverviewTab
              includeInternal={includeInternal}
              onOpenUser={(userId) => {
                setPendingUserId(userId);
                setTab("users");
              }}
              onJumpTab={(nextTab) => setTab(nextTab)}
            />
          )}

          {tab === "users" && (
            <UsersTab
              currentUserId={currentUser?.id}
              includeInternal={includeInternal}
              onToggleIncludeInternal={() =>
                setIncludeInternal((prev) => !prev)
              }
              initialUserId={pendingUserId}
              onClearInitialUser={() => setPendingUserId(null)}
            />
          )}

          {tab === "content" && <ContentTab />}

          {tab === "system" && <SystemTab />}
        </main>
      </div>
    </div>
  );
}
