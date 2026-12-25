"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Eye,
  EyeOff,
  Flag,
  KeyRound,
  Lock,
  Mail,
  RefreshCw,
  Save,
  Shield,
  ShieldOff,
  Trash2,
  Unlock,
  X,
} from "lucide-react";
import { adminService } from "@/services/adminService";
import type {
  AdminUserDetailResponse,
  AdminUserItem,
  AdminUsersResponse,
} from "./types";
import { ReminderModal } from "./ReminderModal";

const GOALS = ["N5", "N4", "N3", "N2", "N1", "BrSE"];

function statusLabel(status: string) {
  if (status === "suspended") return "Tạm khóa";
  if (status === "inactive") return "Chưa kích hoạt";
  return "Hoạt động";
}

function statusClass(status: string) {
  if (status === "suspended") return "n3-badge-err";
  if (status === "inactive") return "adm-badge adm-badge-warn";
  return "n3-badge-ok";
}

function fmtDate(d: string | null | undefined) {
  if (!d) return "—";
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return String(d).slice(0, 10);
  return dt.toLocaleDateString("vi-VN");
}

function fmtDateTime(d: string | null | undefined) {
  if (!d) return "—";
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return "—";
  return dt.toLocaleString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function UsersTab({
  currentUserId,
  includeInternal,
  onToggleIncludeInternal,
  initialUserId,
  onClearInitialUser,
}: {
  currentUserId?: string;
  includeInternal: boolean;
  onToggleIncludeInternal: () => void;
  initialUserId?: string | null;
  onClearInitialUser?: () => void;
}) {
  const [data, setData] = useState<AdminUsersResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Filters & Pagination
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState("all");
  const [goalFilter, setGoalFilter] = useState("all");
  const [engagementFilter, setEngagementFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(15);

  // Selection for Bulk Reminder
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [reminderRecipients, setReminderRecipients] = useState<
    Array<{ id: string; email: string; display_name: string }> | null
  >(null);

  // Slide-over Detail Drawer
  const [detail, setDetail] = useState<AdminUserDetailResponse | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [statsForm, setStatsForm] = useState({
    total_xp: 0,
    streak_count: 0,
    longest_streak: 0,
    kaiwa_minutes: 0,
    quiz_attempts: 0,
    quiz_avg_score: 0,
  });
  const [statsSaving, setStatsSaving] = useState(false);
  const [customPassword, setCustomPassword] = useState("");
  const [resetResult, setResetResult] = useState<string | null>(null);
  const [copiedPwd, setCopiedPwd] = useState(false);

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 2800);
  };

  const loadUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const res = await adminService.getUsers({
        search,
        status: statusFilter,
        role: roleFilter,
        goal: goalFilter,
        engagement: engagementFilter,
        includeInternal,
        page,
        limit,
      });
      setData(res);
      setSelectedIds([]);
    } catch {
      setError("Không thể tải danh sách người dùng.");
    } finally {
      setLoading(false);
    }
  }, [
    search,
    statusFilter,
    roleFilter,
    goalFilter,
    engagementFilter,
    includeInternal,
    page,
    limit,
  ]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadUsers();
    }, 180);
    return () => clearTimeout(t);
  }, [loadUsers]);

  const openDetail = useCallback(async (userId: string) => {
    try {
      setDetailLoading(true);
      setResetResult(null);
      setCustomPassword("");
      setCopiedPwd(false);
      const d = await adminService.getUserDetail(userId);
      setDetail(d);
      setStatsForm({
        total_xp: d.user.total_xp,
        streak_count: d.user.streak_count,
        longest_streak: d.user.longest_streak,
        kaiwa_minutes: d.user.kaiwa_minutes,
        quiz_attempts: d.user.quiz_attempts,
        quiz_avg_score: d.user.quiz_avg_score,
      });
    } catch {
      setError("Không thể tải hồ sơ học viên.");
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialUserId) {
      void openDetail(initialUserId);
      onClearInitialUser?.();
    }
  }, [initialUserId, openDetail, onClearInitialUser]);

  async function handleUpdate(
    user: AdminUserItem,
    payload: {
      role?: "student" | "admin";
      status?: "active" | "suspended" | "inactive";
      target_goal?: string;
      is_internal?: boolean;
    },
    successMsg: string,
  ) {
    try {
      setBusyId(user.id);
      setError("");
      await adminService.updateUser(user.id, payload);
      flash(successMsg);
      await loadUsers();
      if (detail?.user.id === user.id) {
        await openDetail(user.id);
      }
    } catch {
      setError("Cập nhật tài khoản thất bại (kiểm tra quyền Admin).");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(user: AdminUserItem) {
    if (
      !confirm(
        `Xác nhận XÓA vĩnh viễn tài khoản "${user.display_name || user.email}" (${user.email})?`,
      )
    ) {
      return;
    }
    try {
      setBusyId(user.id);
      setError("");
      await adminService.deleteUser(user.id);
      flash(`Đã xóa tài khoản ${user.email}.`);
      if (detail?.user.id === user.id) setDetail(null);
      await loadUsers();
    } catch {
      setError("Không thể xóa tài khoản (hạ quyền Admin trước nếu là Admin).");
    } finally {
      setBusyId(null);
    }
  }

  async function handleSaveStats(e: React.FormEvent) {
    e.preventDefault();
    if (!detail) return;
    try {
      setStatsSaving(true);
      setError("");
      await adminService.adjustUserStats(detail.user.id, statsForm);
      flash("Đã cập nhật chỉ số học tập.");
      await Promise.all([loadUsers(), openDetail(detail.user.id)]);
    } catch {
      setError("Không thể điều chỉnh chỉ số học tập.");
    } finally {
      setStatsSaving(false);
    }
  }

  async function handleResetPassword() {
    if (!detail) return;
    try {
      setBusyId(detail.user.id);
      setError("");
      const res = await adminService.resetUserPassword(
        detail.user.id,
        customPassword,
      );
      setResetResult(res.temporaryPassword);
      setCustomPassword("");
      flash(`Đã đặt lại mật khẩu cho ${res.email}.`);
    } catch {
      setError("Không thể đặt lại mật khẩu (tối thiểu 6 ký tự nếu tự nhập).");
    } finally {
      setBusyId(null);
    }
  }

  async function handleExportCsv() {
    try {
      setExporting(true);
      setError("");
      await adminService.exportUsersCsv({
        search,
        status: statusFilter,
        role: roleFilter,
        goal: goalFilter,
        engagement: engagementFilter,
        includeInternal,
      });
      flash("Đã xuất file brsego-users.csv.");
    } catch {
      setError("Không thể xuất file CSV.");
    } finally {
      setExporting(false);
    }
  }

  const users = data?.users ?? [];
  const pagination = data?.pagination ?? {
    page: 1,
    limit,
    total: 0,
    totalPages: 1,
  };
  const allSelected =
    users.length > 0 && users.every((u) => selectedIds.includes(u.id));

  function toggleAll() {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(users.map((u) => u.id));
    }
  }

  function toggleOne(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  function openBulkReminder() {
    const pool =
      selectedIds.length > 0
        ? users.filter((u) => selectedIds.includes(u.id))
        : users;
    setReminderRecipients(
      pool.map((u) => ({
        id: u.id,
        email: u.email,
        display_name: u.display_name,
      })),
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      {/* 5-Filter Bar */}
      <section className="adm-card">
        <div className="adm-filter-bar">
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Tìm theo tên, email hoặc username..."
          />
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Lọc trạng thái"
          >
            <option value="all">Mọi trạng thái</option>
            <option value="active">Đang hoạt động</option>
            <option value="suspended">Tạm khóa</option>
            <option value="inactive">Chưa kích hoạt</option>
          </select>
          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Lọc vai trò"
          >
            <option value="all">Mọi phân quyền</option>
            <option value="student">Học viên</option>
            <option value="admin">Admin</option>
          </select>
          <select
            value={goalFilter}
            onChange={(e) => {
              setGoalFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Lọc mục tiêu"
          >
            <option value="all">Mọi mục tiêu</option>
            {GOALS.map((g) => (
              <option key={g} value={g}>
                {g === "BrSE" ? "Lộ trình BrSE" : `JLPT ${g}`}
              </option>
            ))}
          </select>
          <select
            value={engagementFilter}
            onChange={(e) => {
              setEngagementFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Lọc tương tác"
          >
            <option value="all">Mọi tương tác</option>
            <option value="active_today">Hoạt động hôm nay</option>
            <option value="inactive_7d">Nghỉ ≥ 7 ngày</option>
            <option value="inactive_30d">Nghỉ ≥ 30 ngày</option>
            <option value="never_studied">Chưa từng học</option>
          </select>
        </div>

        <div className="adm-action-bar">
          <div className="row" style={{ gap: 8 }}>
            <button
              type="button"
              className={`adm-qa-toggle ${includeInternal ? "is-on" : ""}`}
              onClick={() => {
                onToggleIncludeInternal();
                setPage(1);
              }}
            >
              {includeInternal ? <Eye size={14} /> : <EyeOff size={14} />}
              Hiện tài khoản QA ({data?.summary.internalCount ?? 0})
            </button>
            <span className="adm-muted">
              Khớp <b>{pagination.total}</b> tài khoản
            </span>
          </div>

          <div className="row" style={{ gap: 8 }}>
            <button
              type="button"
              className="adm-btn"
              onClick={openBulkReminder}
              disabled={users.length === 0}
            >
              <Mail size={14} />
              {selectedIds.length > 0
                ? `Nhắc nhở (${selectedIds.length})`
                : "Nhắc nhở trang này"}
            </button>
            <button
              type="button"
              className="adm-btn adm-btn-accent"
              onClick={() => void handleExportCsv()}
              disabled={exporting}
            >
              <Download size={14} /> {exporting ? "Đang xuất..." : "Xuất CSV"}
            </button>
            <button
              type="button"
              className="adm-btn"
              onClick={() => void loadUsers()}
              disabled={loading}
            >
              <RefreshCw size={14} /> Làm mới
            </button>
          </div>
        </div>
      </section>

      {error && <div className="adm-alert is-err">{error}</div>}
      {notice && <div className="adm-alert is-ok">{notice}</div>}

      {/* Paginated Users Table */}
      <section className="adm-card" style={{ padding: 0, gap: 0 }}>
        <div className="n3-table-wrap">
          <table className="n3-table">
            <thead>
              <tr>
                <th style={{ width: 38, textAlign: "center" }}>
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleAll}
                    aria-label="Chọn tất cả"
                  />
                </th>
                <th>Người dùng</th>
                <th>Mục tiêu</th>
                <th>Quyền & Trạng thái</th>
                <th>XP / Streak / Từ</th>
                <th>Hoạt động cuối</th>
                <th style={{ textAlign: "right" }}>Thao tác nhanh</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: "center", padding: "2rem" }}>
                    <span className="adm-muted">Đang tải danh sách...</span>
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: "center", padding: "2rem" }}>
                    <span className="adm-muted">
                      Không tìm thấy tài khoản khớp bộ lọc.
                    </span>
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const isSelf = u.id === currentUserId;
                  return (
                    <tr
                      key={u.id}
                      className="admin-user-clickable"
                      onClick={() => void openDetail(u.id)}
                    >
                      <td
                        style={{ textAlign: "center" }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(u.id)}
                          onChange={() => toggleOne(u.id)}
                          aria-label={`Chọn ${u.email}`}
                        />
                      </td>
                      <td>
                        <div
                          style={{
                            fontWeight: 700,
                            display: "flex",
                            alignItems: "center",
                            gap: 6,
                            flexWrap: "wrap",
                          }}
                        >
                          <span>{u.display_name || "Chưa đặt tên"}</span>
                          {u.is_internal && (
                            <span className="adm-badge adm-badge-qa">QA</span>
                          )}
                        </div>
                        <small className="adm-muted">
                          {u.email} ·{" "}
                          {u.auth_provider === "google" ? "Google" : "Local"}
                        </small>
                      </td>
                      <td>
                        <span className="adm-badge adm-badge-goal">
                          {u.target_goal}
                        </span>
                      </td>
                      <td>
                        <div
                          style={{
                            display: "flex",
                            flexWrap: "wrap",
                            gap: 4,
                          }}
                        >
                          <span
                            className={
                              u.role === "admin"
                                ? "adm-badge adm-badge-admin"
                                : "n3-badge-muted"
                            }
                          >
                            {u.role === "admin" ? "Admin" : "Học viên"}
                          </span>
                          <span className={statusClass(u.status)}>
                            {statusLabel(u.status)}
                          </span>
                        </div>
                      </td>
                      <td style={{ fontSize: "0.84rem" }}>
                        <b>{u.total_xp}</b> XP · Streak <b>{u.streak_count}</b>
                        <div className="adm-muted">
                          {u.vocab_count} từ · {u.kaiwa_minutes}p Kaiwa
                        </div>
                      </td>
                      <td style={{ fontSize: "0.82rem" }}>
                        <div>{u.last_active_date || "Chưa học"}</div>
                        <small className="adm-muted">
                          Login: {fmtDate(u.last_login_at)}
                        </small>
                      </td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <div
                          className="row"
                          style={{ justifyContent: "flex-end", gap: 5 }}
                        >
                          <button
                            type="button"
                            className="n3-icon-btn"
                            title="Xem hồ sơ học tập"
                            onClick={() => void openDetail(u.id)}
                          >
                            <Eye size={14} />
                          </button>
                          <button
                            type="button"
                            className="n3-icon-btn"
                            title={
                              u.role === "admin"
                                ? "Hạ quyền Admin"
                                : "Cấp quyền Admin"
                            }
                            disabled={busyId === u.id || isSelf}
                            onClick={() =>
                              void handleUpdate(
                                u,
                                {
                                  role:
                                    u.role === "admin" ? "student" : "admin",
                                },
                                u.role === "admin"
                                  ? `Đã hạ quyền ${u.email}`
                                  : `Đã cấp quyền Admin cho ${u.email}`,
                              )
                            }
                          >
                            {u.role === "admin" ? (
                              <ShieldOff size={14} />
                            ) : (
                              <Shield size={14} />
                            )}
                          </button>
                          <button
                            type="button"
                            className="n3-icon-btn"
                            title={
                              u.status === "suspended"
                                ? "Mở khóa tài khoản"
                                : "Khóa tài khoản"
                            }
                            disabled={busyId === u.id || isSelf}
                            onClick={() =>
                              void handleUpdate(
                                u,
                                {
                                  status:
                                    u.status === "suspended"
                                      ? "active"
                                      : "suspended",
                                },
                                u.status === "suspended"
                                  ? `Đã mở khóa ${u.email}`
                                  : `Đã khóa ${u.email}`,
                              )
                            }
                          >
                            {u.status === "suspended" ? (
                              <Unlock size={14} />
                            ) : (
                              <Lock size={14} />
                            )}
                          </button>
                          <button
                            type="button"
                            className="n3-icon-btn"
                            title={
                              u.is_internal
                                ? "Bỏ đánh dấu QA/Nội bộ"
                                : "Đánh dấu tài khoản QA/Nội bộ"
                            }
                            disabled={busyId === u.id}
                            onClick={() =>
                              void handleUpdate(
                                u,
                                { is_internal: !u.is_internal },
                                u.is_internal
                                  ? `Đã bỏ đánh dấu QA cho ${u.email}`
                                  : `Đã đánh dấu QA cho ${u.email}`,
                              )
                            }
                          >
                            <Flag size={14} />
                          </button>
                          <button
                            type="button"
                            className="n3-icon-btn"
                            title="Xóa tài khoản"
                            disabled={
                              busyId === u.id || isSelf || u.role === "admin"
                            }
                            onClick={() => void handleDelete(u)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="adm-pagination">
          <div className="row" style={{ gap: 8 }}>
            <span className="adm-muted">
              Trang <b>{pagination.page}</b> / <b>{pagination.totalPages}</b> (
              {pagination.total} tài khoản)
            </span>
            <select
              className="adm-input"
              style={{ width: "auto", minHeight: 32, padding: "0.2rem 0.5rem" }}
              value={limit}
              onChange={(e) => {
                setLimit(Number(e.target.value));
                setPage(1);
              }}
            >
              <option value={10}>10 / trang</option>
              <option value={15}>15 / trang</option>
              <option value={30}>30 / trang</option>
              <option value={50}>50 / trang</option>
            </select>
          </div>
          <div className="row" style={{ gap: 6 }}>
            <button
              type="button"
              className="adm-btn"
              disabled={pagination.page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft size={14} /> Trước
            </button>
            <button
              type="button"
              className="adm-btn"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() =>
                setPage((p) => Math.min(pagination.totalPages, p + 1))
              }
            >
              Sau <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </section>

      {/* Slide-over Student Detail Drawer */}
      {(detail || detailLoading) && (
        <div
          className="admin-drawer-backdrop"
          onClick={() => setDetail(null)}
        >
          <aside className="admin-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="row" style={{ justifyContent: "space-between" }}>
              <div>
                <small className="adm-muted">Hồ sơ học tập chi tiết</small>
                <h2 style={{ margin: "0.15rem 0 0", fontSize: "1.2rem" }}>
                  {detail?.user.display_name || "Đang tải..."}
                </h2>
                {detail && (
                  <small className="adm-muted">{detail.user.email}</small>
                )}
              </div>
              <button
                type="button"
                className="n3-icon-btn"
                onClick={() => setDetail(null)}
                aria-label="Đóng"
              >
                <X size={16} />
              </button>
            </div>

            {detailLoading && !detail && (
              <p className="adm-muted">Đang tải tiến độ học viên...</p>
            )}

            {detail && (
              <>
                {/* Account meta */}
                <div className="adm-card" style={{ padding: "0.9rem 1rem" }}>
                  <div className="admin-kv-row">
                    <span>Vai trò & Trạng thái</span>
                    <div className="row" style={{ gap: 6 }}>
                      <span
                        className={
                          detail.user.role === "admin"
                            ? "adm-badge adm-badge-admin"
                            : "n3-badge-muted"
                        }
                      >
                        {detail.user.role === "admin" ? "Admin" : "Học viên"}
                      </span>
                      <span className={statusClass(detail.user.status)}>
                        {statusLabel(detail.user.status)}
                      </span>
                      {detail.user.is_internal && (
                        <span className="adm-badge adm-badge-qa">QA</span>
                      )}
                    </div>
                  </div>
                  <div className="admin-kv-row">
                    <span>Mục tiêu học tập</span>
                    <select
                      className="adm-input"
                      style={{ width: 140, minHeight: 32 }}
                      value={detail.user.target_goal}
                      onChange={(e) =>
                        void handleUpdate(
                          detail.user,
                          { target_goal: e.target.value },
                          `Đã đổi mục tiêu thành ${e.target.value}`,
                        )
                      }
                    >
                      {GOALS.map((g) => (
                        <option key={g} value={g}>
                          {g === "BrSE" ? "Lộ trình BrSE" : `JLPT ${g}`}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="admin-kv-row">
                    <span>Ngày đăng ký</span>
                    <b>{fmtDateTime(detail.user.created_at)}</b>
                  </div>
                  <div className="admin-kv-row">
                    <span>Đăng nhập gần nhất</span>
                    <b>{fmtDateTime(detail.user.last_login_at)}</b>
                  </div>
                  <div className="admin-kv-row">
                    <span>Ngày học cuối</span>
                    <b>{detail.user.last_active_date || "Chưa có"}</b>
                  </div>
                </div>

                {/* Skill Progress */}
                <div className="adm-card" style={{ padding: "0.9rem 1rem" }}>
                  <h3 style={{ margin: 0, fontSize: "0.95rem" }}>
                    Tiến độ theo kỹ năng
                  </h3>
                  <div className="adm-skill-grid">
                    <div className="adm-skill-box">
                      <small>Từ vựng / Kanji đã ôn</small>
                      <strong>
                        {detail.skillProgress.vocabLearned} /{" "}
                        {detail.skillProgress.totalVocabPool}
                      </strong>
                      <small>
                        Thuộc: {detail.skillProgress.vocabMastered} · Đến hạn:{" "}
                        {detail.skillProgress.vocabDueToday}
                      </small>
                    </div>
                    <div className="adm-skill-box">
                      <small>Điểm trung bình Quiz</small>
                      <strong>{detail.skillProgress.quizAvgScore}%</strong>
                      <small>
                        Tổng {detail.skillProgress.quizAttempts} lượt làm bài
                      </small>
                    </div>
                    <div className="adm-skill-box">
                      <small>Luyện nói Kaiwa 15m</small>
                      <strong>{detail.skillProgress.kaiwaMinutes} phút</strong>
                      <small>XP: {detail.user.total_xp}</small>
                    </div>
                    <div className="adm-skill-box">
                      <small>Streak hiện tại / Kỷ lục</small>
                      <strong>
                        {detail.user.streak_count} / {detail.user.longest_streak}
                      </strong>
                      <small>
                        IT Vocab: {detail.skillProgress.itVocabLearned}/
                        {detail.skillProgress.totalItVocabPool}
                      </small>
                    </div>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    <div>
                      <div className="row" style={{ justifyContent: "space-between", fontSize: "0.8rem" }}>
                        <span>Tiến độ JLPT</span>
                        <b>{detail.skillProgress.jlptPercent}%</b>
                      </div>
                      <div className="adm-bar-track">
                        <div
                          className="adm-bar-fill"
                          style={{ width: `${detail.skillProgress.jlptPercent}%` }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="row" style={{ justifyContent: "space-between", fontSize: "0.8rem" }}>
                        <span>Tiến độ thuật ngữ BrSE</span>
                        <b>{detail.skillProgress.brsePercent}%</b>
                      </div>
                      <div className="adm-bar-track">
                        <div
                          className="adm-bar-fill is-ok"
                          style={{ width: `${detail.skillProgress.brsePercent}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Recent Activities */}
                <div className="adm-card" style={{ padding: "0.9rem 1rem" }}>
                  <h3 style={{ margin: 0, fontSize: "0.95rem" }}>
                    Lịch sử hoạt động gần nhất ({detail.recentActivities.length})
                  </h3>
                  {detail.recentActivities.length === 0 ? (
                    <p className="adm-muted" style={{ margin: 0 }}>
                      Chưa ghi nhận hoạt động nào gần đây.
                    </p>
                  ) : (
                    <div className="admin-list">
                      {detail.recentActivities.map((act) => (
                        <div key={act.id} className="admin-list-row">
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 650, fontSize: "0.86rem" }}>
                              {act.title}
                            </div>
                            <small className="adm-muted">{act.meta}</small>
                          </div>
                          <small className="adm-muted" style={{ flexShrink: 0 }}>
                            {fmtDateTime(act.timestamp)}
                          </small>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Adjust Stats Form */}
                <form
                  className="adm-card"
                  style={{ padding: "0.9rem 1rem" }}
                  onSubmit={handleSaveStats}
                >
                  <h3 style={{ margin: 0, fontSize: "0.95rem" }}>
                    Hỗ trợ kỹ thuật — Điều chỉnh chỉ số
                  </h3>
                  <div className="admin-form-grid">
                    <div className="admin-form-field">
                      <label>Tổng XP</label>
                      <input
                        type="number"
                        min={0}
                        value={statsForm.total_xp}
                        onChange={(e) =>
                          setStatsForm({
                            ...statsForm,
                            total_xp: Number(e.target.value),
                          })
                        }
                      />
                    </div>
                    <div className="admin-form-field">
                      <label>Streak hiện tại</label>
                      <input
                        type="number"
                        min={0}
                        value={statsForm.streak_count}
                        onChange={(e) =>
                          setStatsForm({
                            ...statsForm,
                            streak_count: Number(e.target.value),
                          })
                        }
                      />
                    </div>
                    <div className="admin-form-field">
                      <label>Streak cao nhất</label>
                      <input
                        type="number"
                        min={0}
                        value={statsForm.longest_streak}
                        onChange={(e) =>
                          setStatsForm({
                            ...statsForm,
                            longest_streak: Number(e.target.value),
                          })
                        }
                      />
                    </div>
                    <div className="admin-form-field">
                      <label>Phút luyện Kaiwa</label>
                      <input
                        type="number"
                        min={0}
                        value={statsForm.kaiwa_minutes}
                        onChange={(e) =>
                          setStatsForm({
                            ...statsForm,
                            kaiwa_minutes: Number(e.target.value),
                          })
                        }
                      />
                    </div>
                    <div className="admin-form-field">
                      <label>Số lượt Quiz</label>
                      <input
                        type="number"
                        min={0}
                        value={statsForm.quiz_attempts}
                        onChange={(e) =>
                          setStatsForm({
                            ...statsForm,
                            quiz_attempts: Number(e.target.value),
                          })
                        }
                      />
                    </div>
                    <div className="admin-form-field">
                      <label>Điểm TB Quiz (%)</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={statsForm.quiz_avg_score}
                        onChange={(e) =>
                          setStatsForm({
                            ...statsForm,
                            quiz_avg_score: Number(e.target.value),
                          })
                        }
                      />
                    </div>
                  </div>
                  <div className="row" style={{ justifyContent: "flex-end" }}>
                    <button
                      type="submit"
                      className="adm-btn adm-btn-accent"
                      disabled={statsSaving}
                    >
                      <Save size={14} />
                      {statsSaving ? "Đang lưu..." : "Lưu chỉ số"}
                    </button>
                  </div>
                </form>

                {/* Reset Password */}
                <div className="adm-card" style={{ padding: "0.9rem 1rem" }}>
                  <h3 style={{ margin: 0, fontSize: "0.95rem" }}>
                    Đặt lại mật khẩu
                  </h3>
                  <div className="row" style={{ gap: 8 }}>
                    <input
                      type="text"
                      className="adm-input"
                      style={{ flex: 1 }}
                      value={customPassword}
                      onChange={(e) => setCustomPassword(e.target.value)}
                      placeholder="Để trống để tạo mật khẩu ngẫu nhiên..."
                    />
                    <button
                      type="button"
                      className="adm-btn adm-btn-primary"
                      disabled={busyId === detail.user.id}
                      onClick={() => void handleResetPassword()}
                    >
                      <KeyRound size={14} /> Đặt lại
                    </button>
                  </div>
                  {resetResult && (
                    <div className="adm-alert is-ok">
                      <span>
                        Mật khẩu tạm: <b>{resetResult}</b>
                      </span>
                      <button
                        type="button"
                        className="adm-btn"
                        onClick={() => {
                          void navigator.clipboard.writeText(resetResult);
                          setCopiedPwd(true);
                          setTimeout(() => setCopiedPwd(false), 1800);
                        }}
                      >
                        {copiedPwd ? <Check size={14} /> : <Copy size={14} />}
                        {copiedPwd ? "Đã chép" : "Sao chép"}
                      </button>
                    </div>
                  )}
                </div>

                {/* Drawer Quick Actions */}
                <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className="adm-btn"
                    disabled={detail.user.id === currentUserId}
                    onClick={() =>
                      void handleUpdate(
                        detail.user,
                        {
                          status:
                            detail.user.status === "suspended"
                              ? "active"
                              : "suspended",
                        },
                        detail.user.status === "suspended"
                          ? "Đã mở khóa tài khoản."
                          : "Đã khóa tài khoản.",
                      )
                    }
                  >
                    {detail.user.status === "suspended" ? (
                      <Unlock size={14} />
                    ) : (
                      <Lock size={14} />
                    )}
                    {detail.user.status === "suspended" ? "Mở khóa" : "Khóa TK"}
                  </button>
                  <button
                    type="button"
                    className="adm-btn"
                    onClick={() =>
                      void handleUpdate(
                        detail.user,
                        { is_internal: !detail.user.is_internal },
                        detail.user.is_internal
                          ? "Đã bỏ đánh dấu QA."
                          : "Đã đánh dấu tài khoản QA.",
                      )
                    }
                  >
                    <Flag size={14} />
                    {detail.user.is_internal ? "Bỏ đánh dấu QA" : "Đánh dấu QA"}
                  </button>
                  <button
                    type="button"
                    className="adm-btn"
                    onClick={() =>
                      setReminderRecipients([
                        {
                          id: detail.user.id,
                          email: detail.user.email,
                          display_name: detail.user.display_name,
                        },
                      ])
                    }
                  >
                    <Mail size={14} /> Gửi nhắc nhở
                  </button>
                  {detail.user.id !== currentUserId &&
                    detail.user.role !== "admin" && (
                      <button
                        type="button"
                        className="adm-btn adm-btn-danger"
                        onClick={() => void handleDelete(detail.user)}
                      >
                        <Trash2 size={14} /> Xóa TK
                      </button>
                    )}
                </div>
              </>
            )}
          </aside>
        </div>
      )}

      {reminderRecipients && (
        <ReminderModal
          recipients={reminderRecipients}
          onClose={() => setReminderRecipients(null)}
        />
      )}
    </div>
  );
}
