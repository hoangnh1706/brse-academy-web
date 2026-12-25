"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Database,
  RefreshCw,
  Server,
  Settings2,
} from "lucide-react";
import { adminService } from "@/services/adminService";
import type { AdminAuditLogsResponse, AdminSystemResponse } from "./types";

function formatUptime(sec: number) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) return `${h}g ${m}p ${s}s`;
  if (m > 0) return `${m}p ${s}s`;
  return `${s}s`;
}

export function SystemTab() {
  const [sys, setSys] = useState<AdminSystemResponse | null>(null);
  const [logs, setLogs] = useState<AdminAuditLogsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [logSearch, setLogSearch] = useState("");
  const [logPage, setLogPage] = useState(1);

  const loadSystem = useCallback(async () => {
    try {
      setError("");
      setSys(await adminService.getSystemStatus());
    } catch {
      setError("Không thể kiểm tra trạng thái hệ thống.");
    }
  }, []);

  const loadLogs = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const res = await adminService.getAuditLogs(logPage, 15, logSearch);
      setLogs(res);
    } catch {
      setError("Không thể tải nhật ký thao tác.");
    } finally {
      setLoading(false);
    }
  }, [logPage, logSearch]);

  useEffect(() => {
    void loadSystem();
  }, [loadSystem]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadLogs();
    }, 180);
    return () => clearTimeout(t);
  }, [loadLogs]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.15rem" }}>
      <div className="adm-action-bar">
        <span className="adm-muted">
          Nhật ký thao tác được lưu bền vững trong PostgreSQL (admin_audit_logs).
        </span>
        <button
          type="button"
          className="adm-btn"
          onClick={() => {
            void loadSystem();
            void loadLogs();
          }}
        >
          <RefreshCw size={14} /> Làm mới
        </button>
      </div>

      {error && <div className="adm-alert is-err">{error}</div>}

      {/* DB & Runtime */}
      {sys && (
        <div className="admin-two-col">
          <section className="adm-card">
            <div className="adm-card-head">
              <h3>
                <Database size={17} /> Kết nối Database
              </h3>
              <span
                className={
                  sys.dbStatus === "connected" ? "n3-badge-ok" : "n3-badge-err"
                }
              >
                {sys.dbStatus === "connected" ? "Đã kết nối" : "Lỗi kết nối"}
              </span>
            </div>
            <div>
              <div className="admin-kv-row">
                <span>Độ trễ phản hồi (ping)</span>
                <b>{sys.dbLatencyMs} ms</b>
              </div>
              <div className="admin-kv-row">
                <span>Bảng users</span>
                <b>{sys.tableCounts.users}</b>
              </div>
              <div className="admin-kv-row">
                <span>Bảng vocabularies</span>
                <b>{sys.tableCounts.vocabularies}</b>
              </div>
              <div className="admin-kv-row">
                <span>Bảng quizzes / specs</span>
                <b>
                  {sys.tableCounts.quizzes} / {sys.tableCounts.specs}
                </b>
              </div>
              <div className="admin-kv-row">
                <span>Bảng user_vocab_progress</span>
                <b>{sys.tableCounts.vocabProgress}</b>
              </div>
              <div className="admin-kv-row">
                <span>Bảng admin_audit_logs</span>
                <b>{sys.tableCounts.auditLogs}</b>
              </div>
            </div>
          </section>

          <section className="adm-card">
            <div className="adm-card-head">
              <h3>
                <Settings2 size={17} /> Cấu hình & Môi trường
              </h3>
              <span className="adm-badge adm-badge-goal">
                <Server size={12} /> {sys.runtime.platform}
              </span>
            </div>
            <div>
              <div className="admin-kv-row">
                <span>Node.js</span>
                <b>{sys.runtime.nodeVersion}</b>
              </div>
              <div className="admin-kv-row">
                <span>Uptime phiên</span>
                <b>{formatUptime(sys.runtime.uptimeSeconds)}</b>
              </div>
              <div className="admin-kv-row">
                <span>Google Sign-In</span>
                <span
                  className={
                    sys.config.googleAuthConfigured
                      ? "n3-badge-ok"
                      : "n3-badge-muted"
                  }
                >
                  {sys.config.googleAuthConfigured ? "Đã bật" : "Chưa cấu hình"}
                </span>
              </div>
              <div className="admin-kv-row">
                <span>Gemini AI</span>
                <span
                  className={
                    sys.config.geminiConfigured
                      ? "n3-badge-ok"
                      : "n3-badge-muted"
                  }
                >
                  {sys.config.geminiConfigured ? "Đã cấu hình" : "Chưa có key"}
                </span>
              </div>
              <div className="admin-kv-row">
                <span>CORS Origin</span>
                <b style={{ fontSize: "0.82rem" }}>{sys.config.corsOrigin}</b>
              </div>
              <div className="admin-kv-row" style={{ alignItems: "flex-start" }}>
                <span>ADMIN_EMAILS</span>
                <div style={{ textAlign: "right", fontSize: "0.8rem" }}>
                  {sys.config.adminEmails.length > 0
                    ? sys.config.adminEmails.join(", ")
                    : "Chưa thiết lập"}
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Persistent Audit Logs */}
      <section className="adm-card" style={{ padding: 0, gap: 0 }}>
        <div
          className="adm-card-head"
          style={{ padding: "1rem 1.25rem", borderBottom: "1px solid var(--border)" }}
        >
          <h3>
            <ClipboardList size={17} /> Nhật ký thao tác quản trị (Audit Log)
          </h3>
          <input
            type="text"
            className="adm-input"
            style={{ maxWidth: 300 }}
            value={logSearch}
            onChange={(e) => {
              setLogSearch(e.target.value);
              setLogPage(1);
            }}
            placeholder="Tìm admin, hành động, đối tượng..."
          />
        </div>

        <div className="n3-table-wrap">
          <table className="n3-table">
            <thead>
              <tr>
                <th>Thời gian</th>
                <th>Quản trị viên</th>
                <th>Hành động</th>
                <th>Đối tượng</th>
                <th>Chi tiết</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: "center", padding: "2rem" }}>
                    <span className="adm-muted">Đang tải nhật ký...</span>
                  </td>
                </tr>
              ) : !logs || logs.items.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: "center", padding: "2rem" }}>
                    <span className="adm-muted">Chưa có bản ghi nhật ký nào.</span>
                  </td>
                </tr>
              ) : (
                logs.items.map((item) => (
                  <tr key={item.id}>
                    <td style={{ fontSize: "0.8rem", whiteSpace: "nowrap" }}>
                      {new Date(item.created_at).toLocaleString("vi-VN")}
                    </td>
                    <td style={{ fontWeight: 650, fontSize: "0.84rem" }}>
                      {item.actor_email}
                    </td>
                    <td>
                      <span className="adm-badge adm-badge-goal">
                        {item.action}
                      </span>
                    </td>
                    <td style={{ fontSize: "0.84rem" }}>{item.target_label}</td>
                    <td className="adm-muted" style={{ maxWidth: 320 }}>
                      {item.details || "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {logs && (
          <div className="adm-pagination">
            <span className="adm-muted">
              Trang <b>{logs.pagination.page}</b> /{" "}
              <b>{logs.pagination.totalPages}</b> ({logs.pagination.total} bản
              ghi)
            </span>
            <div className="row" style={{ gap: 6 }}>
              <button
                type="button"
                className="adm-btn"
                disabled={logs.pagination.page <= 1}
                onClick={() => setLogPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft size={14} /> Trước
              </button>
              <button
                type="button"
                className="adm-btn"
                disabled={logs.pagination.page >= logs.pagination.totalPages}
                onClick={() =>
                  setLogPage((p) =>
                    Math.min(logs.pagination.totalPages, p + 1),
                  )
                }
              >
                Sau <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
