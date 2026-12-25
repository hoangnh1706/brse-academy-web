"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  Flame,
  Mail,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
  UserPlus,
  Users,
} from "lucide-react";
import { adminService } from "@/services/adminService";
import type { AdminOverviewResponse } from "./types";
import { ReminderModal } from "./ReminderModal";

export function OverviewTab({
  includeInternal,
  onOpenUser,
  onJumpTab,
}: {
  includeInternal: boolean;
  onOpenUser: (userId: string) => void;
  onJumpTab: (tab: "users" | "content" | "system") => void;
}) {
  const [data, setData] = useState<AdminOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reminderOpen, setReminderOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const res = await adminService.getOverview(includeInternal);
      setData(res);
    } catch {
      setError("Không thể tải dữ liệu tổng quan hệ thống.");
    } finally {
      setLoading(false);
    }
  }, [includeInternal]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading && !data) {
    return (
      <section className="adm-card">
        <p className="adm-muted" style={{ margin: 0 }}>
          Đang tổng hợp số liệu vận hành & giữ chân người học...
        </p>
      </section>
    );
  }

  if (error && !data) {
    return (
      <section className="adm-alert is-err">
        <span>{error}</span>
        <button type="button" className="adm-btn" onClick={() => void load()}>
          <RefreshCw size={14} /> Thử lại
        </button>
      </section>
    );
  }

  if (!data) return null;
  const { summary, retention, topLearners, atRiskLearners, recentUsers } = data;

  const retentionItems = [
    {
      key: "d1",
      label: "D1 Retention",
      desc: "Quay lại sau ≥ 1 ngày kể từ đăng ký",
      bucket: retention.d1,
      tone: retention.d1.rate >= 40 ? "is-ok" : retention.d1.rate >= 20 ? "" : "is-warn",
    },
    {
      key: "d7",
      label: "D7 Retention",
      desc: "Quay lại sau ≥ 7 ngày kể từ đăng ký",
      bucket: retention.d7,
      tone: retention.d7.rate >= 25 ? "is-ok" : retention.d7.rate >= 10 ? "" : "is-warn",
    },
    {
      key: "d30",
      label: "D30 Retention",
      desc: "Quay lại sau ≥ 30 ngày kể từ đăng ký",
      bucket: retention.d30,
      tone: retention.d30.rate >= 15 ? "is-ok" : retention.d30.rate >= 5 ? "" : "is-warn",
    },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.15rem" }}>
      <div className="adm-action-bar">
        <span className="adm-muted">
          {includeInternal
            ? "Đang tính cả tài khoản nội bộ / QA trong báo cáo."
            : `Đang loại trừ ${summary.internalCount} tài khoản nội bộ / QA khỏi số liệu học viên thật.`}
        </span>
        <button
          type="button"
          className="adm-btn"
          onClick={() => void load()}
          disabled={loading}
        >
          <RefreshCw size={14} /> Làm mới
        </button>
      </div>

      {/* 4 KPI Cards */}
      <div className="admin-stats-4">
        <article className="adm-card admin-stat-card" style={{ flexDirection: "row" }}>
          <Users className="adm-kpi-icon" />
          <div className="admin-stat-meta">
            <p>{includeInternal ? "Tổng tài khoản" : "Học viên thực"}</p>
            <h2>{summary.totalUsers}</h2>
            <span className="admin-stat-sub">
              {summary.activeToday} hoạt động hôm nay
            </span>
          </div>
        </article>

        <article className="adm-card admin-stat-card" style={{ flexDirection: "row" }}>
          <Flame className="adm-kpi-icon is-ok" />
          <div className="admin-stat-meta">
            <p>Tổng XP tích lũy</p>
            <h2>{summary.totalXp.toLocaleString("vi-VN")}</h2>
            <span className="admin-stat-sub">
              {summary.totalVocabReviews} lượt ôn SRS
            </span>
          </div>
        </article>

        <article className="adm-card admin-stat-card" style={{ flexDirection: "row" }}>
          <BookOpen className="adm-kpi-icon is-navy" />
          <div className="admin-stat-meta">
            <p>Kho học liệu</p>
            <h2>{summary.totalVocabularies + summary.totalQuizzes + summary.totalSpecs}</h2>
            <span className="admin-stat-sub">
              {summary.totalVocabularies} từ · {summary.totalQuizzes} quiz ·{" "}
              {summary.totalSpecs} spec
            </span>
          </div>
        </article>

        <article className="adm-card admin-stat-card" style={{ flexDirection: "row" }}>
          <ShieldAlert className="adm-kpi-icon is-warn" />
          <div className="admin-stat-meta">
            <p>Trạng thái quản trị</p>
            <h2>{summary.adminCount} Admin</h2>
            <span className="admin-stat-sub">
              {summary.suspendedCount} tạm khóa · {summary.inactiveCount} chưa
              kích hoạt · {summary.internalCount} QA
            </span>
          </div>
        </article>
      </div>

      {/* Retention D1 / D7 / D30 */}
      <section className="adm-card">
        <div className="adm-card-head">
          <h2>
            <TrendingUp size={17} /> Tỷ lệ giữ chân người học (Retention)
          </h2>
          <span className="adm-muted">
            Tính trên nhóm tài khoản đủ tuổi đăng ký
          </span>
        </div>
        <div className="adm-retention-grid">
          {retentionItems.map((item) => (
            <div key={item.key} className="adm-retention-item">
              <div className="adm-retention-top">
                <span>{item.label}</span>
                <strong>{item.bucket.rate}%</strong>
              </div>
              <div className="adm-bar-track">
                <div
                  className={`adm-bar-fill ${item.tone}`}
                  style={{ width: `${Math.min(100, item.bucket.rate)}%` }}
                />
              </div>
              <small className="adm-muted">
                {item.bucket.retained} / {item.bucket.eligible} học viên ·{" "}
                {item.desc}
              </small>
            </div>
          ))}
        </div>
      </section>

      {/* Top Active vs At-Risk Learners */}
      <div className="admin-two-col">
        <section className="adm-card">
          <div className="adm-card-head">
            <h3>
              <Award size={17} /> Top học viên tích cực
            </h3>
            <button
              type="button"
              className="adm-btn"
              onClick={() => onJumpTab("users")}
            >
              Xem tất cả <ArrowRight size={14} />
            </button>
          </div>
          <div className="admin-list">
            {topLearners.length === 0 ? (
              <p className="adm-muted">Chưa có dữ liệu học viên.</p>
            ) : (
              topLearners.map((u, idx) => (
                <button
                  key={u.id}
                  type="button"
                  className="admin-list-row is-clickable"
                  onClick={() => onOpenUser(u.id)}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.7rem",
                      minWidth: 0,
                    }}
                  >
                    <span
                      className={`admin-rank-num ${idx < 3 ? "is-top" : ""}`}
                    >
                      {idx + 1}
                    </span>
                    <div style={{ minWidth: 0 }}>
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
                        <span className="adm-badge adm-badge-goal">
                          {u.target_goal}
                        </span>
                        {u.is_internal && (
                          <span className="adm-badge adm-badge-qa">QA</span>
                        )}
                      </div>
                      <small className="adm-muted">{u.email}</small>
                    </div>
                  </div>
                  <div style={{ textAlign: "right", flexShrink: 0 }}>
                    <div style={{ fontWeight: 800, fontSize: "0.9rem" }}>
                      {u.total_xp} XP
                    </div>
                    <small className="adm-muted">
                      Streak {u.streak_count} · {u.vocab_count} từ
                    </small>
                  </div>
                </button>
              ))
            )}
          </div>
        </section>

        <section className="adm-card">
          <div className="adm-card-head">
            <h3>
              <AlertTriangle size={17} color="#d97706" /> Nhóm sắp rời bỏ (At-Risk)
            </h3>
            {atRiskLearners.length > 0 && (
              <button
                type="button"
                className="adm-btn adm-btn-accent"
                onClick={() => setReminderOpen(true)}
              >
                <Mail size={14} /> Gửi nhắc nhở nhóm này
              </button>
            )}
          </div>
          <p className="adm-muted" style={{ margin: 0 }}>
            Học viên từng có tiến độ nhưng đã nghỉ ≥ 3 ngày.
          </p>
          <div className="admin-list">
            {atRiskLearners.length === 0 ? (
              <p className="adm-muted" style={{ padding: "0.75rem 0" }}>
                Tuyệt vời! Hiện không có học viên nào trong nhóm cảnh báo rời bỏ.
              </p>
            ) : (
              atRiskLearners.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  className="admin-list-row is-clickable"
                  onClick={() => onOpenUser(u.id)}
                >
                  <div style={{ minWidth: 0 }}>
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
                      <span className="adm-badge adm-badge-warn">
                        Nghỉ {u.days_since_active ?? "?"} ngày
                      </span>
                    </div>
                    <small className="adm-muted">{u.email}</small>
                  </div>
                  <div style={{ textAlign: "right", flexShrink: 0 }}>
                    <div style={{ fontWeight: 750, fontSize: "0.86rem" }}>
                      Streak {u.streak_count}
                    </div>
                    <small className="adm-muted">{u.total_xp} XP</small>
                  </div>
                </button>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Recent Signups */}
      <section className="adm-card">
        <div className="adm-card-head">
          <h3>
            <UserPlus size={17} /> Người dùng đăng ký gần đây
          </h3>
          <button
            type="button"
            className="adm-btn"
            onClick={() => onJumpTab("content")}
          >
            <Activity size={14} /> Quản lý học liệu
          </button>
        </div>
        <div className="n3-table-wrap">
          <table className="n3-table">
            <thead>
              <tr>
                <th>Người dùng</th>
                <th>Mục tiêu</th>
                <th>Vai trò</th>
                <th>Phương thức</th>
                <th>Ngày đăng ký</th>
              </tr>
            </thead>
            <tbody>
              {recentUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: "center", padding: "1.5rem" }}>
                    <span className="adm-muted">Chưa có người dùng.</span>
                  </td>
                </tr>
              ) : (
                recentUsers.map((u) => (
                  <tr
                    key={u.id}
                    className="admin-user-clickable"
                    onClick={() => onOpenUser(u.id)}
                  >
                    <td>
                      <div style={{ fontWeight: 700 }}>{u.display_name}</div>
                      <small className="adm-muted">{u.email}</small>
                    </td>
                    <td>
                      <span className="adm-badge adm-badge-goal">
                        {u.target_goal}
                      </span>
                    </td>
                    <td>
                      <span
                        className={
                          u.role === "admin"
                            ? "adm-badge adm-badge-admin"
                            : "n3-badge-muted"
                        }
                      >
                        {u.role === "admin" ? "Admin" : "Học viên"}
                      </span>
                    </td>
                    <td style={{ fontSize: "0.84rem" }}>
                      {u.auth_provider === "google" ? "Google" : "Mật khẩu"}
                    </td>
                    <td style={{ fontSize: "0.84rem" }}>
                      {new Date(u.created_at).toLocaleDateString("vi-VN")}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {reminderOpen && (
        <ReminderModal
          recipients={atRiskLearners.map((u) => ({
            id: u.id,
            email: u.email,
            display_name: u.display_name,
          }))}
          defaultTitle="BrSEgo — Quay lại giữ streak tiếng Nhật cùng bạn nhé!"
          onClose={() => setReminderOpen(false)}
        />
      )}
    </div>
  );
}
