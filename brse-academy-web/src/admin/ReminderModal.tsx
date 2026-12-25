"use client";

import React, { useState } from "react";
import { Check, Copy, Mail, Send, X } from "lucide-react";
import { adminService } from "@/services/adminService";
import type { AdminReminderResponse } from "./types";

interface ReminderRecipientPreview {
  id: string;
  email: string;
  display_name: string;
}

export function ReminderModal({
  recipients,
  defaultTitle = "BrSEgo — Nhắc nhở giữ chuỗi học tập tiếng Nhật",
  defaultMessage = "Chào bạn, đã vài ngày rồi chưa thấy bạn quay lại ôn tập trên BrSEgo. Hãy dành 10 phút hôm nay để ôn Flashcard và giữ streak của bạn nhé!",
  onClose,
}: {
  recipients: ReminderRecipientPreview[];
  defaultTitle?: string;
  defaultMessage?: string;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(defaultTitle);
  const [message, setMessage] = useState(defaultMessage);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<AdminReminderResponse | null>(null);
  const [copied, setCopied] = useState(false);

  const emailList = (result?.recipients ?? recipients)
    .map((r) => r.email)
    .join(", ");
  const bccList = (result?.recipients ?? recipients)
    .map((r) => r.email)
    .join(",");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (recipients.length === 0) {
      setError("Không có người nhận nào được chọn.");
      return;
    }
    setSending(true);
    setError("");
    try {
      const res = await adminService.sendReminder({
        user_ids: recipients.map((r) => r.id),
        title: title.trim(),
        message: message.trim(),
      });
      setResult(res);
    } catch {
      setError("Không thể ghi nhận nhắc nhở. Vui lòng thử lại.");
    } finally {
      setSending(false);
    }
  }

  async function handleCopyEmails() {
    try {
      await navigator.clipboard.writeText(emailList);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="admin-modal-backdrop" onClick={onClose}>
      <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
        <div className="row" style={{ justifyContent: "space-between" }}>
          <h2 style={{ margin: 0, display: "inline-flex", alignItems: "center", gap: 8 }}>
            <Mail size={18} /> Gửi nhắc nhở học viên ({recipients.length})
          </h2>
          <button
            type="button"
            className="n3-icon-btn"
            onClick={onClose}
            aria-label="Đóng"
          >
            <X size={16} />
          </button>
        </div>

        {error && <div className="adm-alert is-err">{error}</div>}

        {result ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.9rem" }}>
            <div className="adm-alert is-ok">
              <span>
                Đã lưu chiến dịch nhắc nhở cho <b>{result.sentCount}</b> học viên
                vào Nhật ký thao tác (Audit Log).
              </span>
            </div>
            <div className="admin-form-field">
              <label>Danh sách email người nhận</label>
              <textarea readOnly value={emailList} style={{ minHeight: 86 }} />
            </div>
            <div className="adm-action-bar">
              <div className="row" style={{ gap: 8 }}>
                <button
                  type="button"
                  className="adm-btn"
                  onClick={() => void handleCopyEmails()}
                >
                  {copied ? <Check size={15} /> : <Copy size={15} />}
                  {copied ? "Đã sao chép" : "Sao chép danh sách email"}
                </button>
                <a
                  className="adm-btn adm-btn-accent"
                  href={`mailto:?bcc=${encodeURIComponent(bccList)}&subject=${encodeURIComponent(result.title)}&body=${encodeURIComponent(result.message)}`}
                >
                  <Mail size={15} /> Mở ứng dụng Email (BCC)
                </a>
              </div>
              <button
                type="button"
                className="adm-btn adm-btn-primary"
                onClick={onClose}
              >
                Hoàn tất
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            style={{ display: "flex", flexDirection: "column", gap: "0.9rem" }}
          >
            <div className="admin-form-field">
              <label>Người nhận ({recipients.length} tài khoản)</label>
              <div
                style={{
                  maxHeight: 96,
                  overflowY: "auto",
                  border: "1px solid var(--border)",
                  borderRadius: 10,
                  padding: "0.55rem 0.7rem",
                  background: "var(--background)",
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 6,
                }}
              >
                {recipients.map((r) => (
                  <span key={r.id} className="adm-badge adm-badge-goal">
                    {r.display_name || r.email}
                  </span>
                ))}
              </div>
            </div>

            <div className="admin-form-field">
              <label>Tiêu đề nhắc nhở *</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="admin-form-field">
              <label>Nội dung thông báo *</label>
              <textarea
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                style={{ minHeight: 110 }}
              />
            </div>

            <p className="adm-muted" style={{ margin: 0 }}>
              Lưu ý: Hệ thống sẽ ghi nhận chiến dịch vào Nhật ký thao tác và
              cung cấp danh sách email / liên kết BCC để gửi ngay qua trình gửi
              email của bạn.
            </p>

            <div className="row" style={{ justifyContent: "flex-end", gap: 8 }}>
              <button type="button" className="adm-btn" onClick={onClose}>
                Hủy
              </button>
              <button
                type="submit"
                className="adm-btn adm-btn-accent"
                disabled={sending}
              >
                <Send size={14} />
                {sending ? "Đang gửi..." : "Ghi nhận & Lấy danh sách gửi"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
