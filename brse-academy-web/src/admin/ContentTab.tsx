"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  BookText,
  FileText,
  HelpCircle,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import { adminService } from "@/services/adminService";
import type {
  AdminQuizItem,
  AdminSpecItem,
  AdminVocabularyItem,
} from "./types";

type ContentKind = "vocab" | "quiz" | "spec";

const EMPTY_VOCAB = {
  word: "",
  meaning_vi: "",
  language: "ja",
  pronunciation: "",
  part_of_speech: "",
  category: "",
  example: "",
  example_translation: "",
  is_it_term: false,
};

const EMPTY_QUIZ = {
  question: "",
  optionsText: "",
  correct_answer: "",
  explanation: "",
  category: "vocabulary",
  lesson_id: "",
};

const EMPTY_SPEC = {
  title: "",
  project_type: "EC",
  difficulty: "Medium",
  content_jp: "",
  content_vi: "",
};

export function ContentTab() {
  const [kind, setKind] = useState<ContentKind>("vocab");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [vocabs, setVocabs] = useState<AdminVocabularyItem[]>([]);
  const [quizzes, setQuizzes] = useState<AdminQuizItem[]>([]);
  const [specs, setSpecs] = useState<AdminSpecItem[]>([]);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [vocabForm, setVocabForm] = useState(EMPTY_VOCAB);
  const [quizForm, setQuizForm] = useState(EMPTY_QUIZ);
  const [specForm, setSpecForm] = useState(EMPTY_SPEC);

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 2600);
  };

  const loadData = useCallback(
    async (q = "") => {
      try {
        setLoading(true);
        setError("");
        if (kind === "vocab") {
          setVocabs(await adminService.getVocabularies(q));
        } else if (kind === "quiz") {
          setQuizzes(await adminService.getQuizzes(q));
        } else {
          setSpecs(await adminService.getSpecs(q));
        }
      } catch {
        setError("Không thể tải danh sách học liệu.");
      } finally {
        setLoading(false);
      }
    },
    [kind],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadData(search);
    }, 180);
    return () => clearTimeout(timer);
  }, [kind, search, loadData]);

  function openCreate() {
    setEditingId(null);
    setError("");
    if (kind === "vocab") setVocabForm(EMPTY_VOCAB);
    if (kind === "quiz") setQuizForm(EMPTY_QUIZ);
    if (kind === "spec") setSpecForm(EMPTY_SPEC);
    setModalOpen(true);
  }

  function openEditVocab(v: AdminVocabularyItem) {
    setEditingId(v.id);
    setVocabForm({
      word: v.word,
      meaning_vi: v.meaning_vi,
      language: v.language || "ja",
      pronunciation: v.pronunciation || "",
      part_of_speech: v.part_of_speech || "",
      category: v.category || "",
      example: v.example || "",
      example_translation: v.example_translation || "",
      is_it_term: Boolean(v.is_it_term),
    });
    setModalOpen(true);
  }

  function openEditQuiz(q: AdminQuizItem) {
    setEditingId(q.id);
    setQuizForm({
      question: q.question,
      optionsText: (q.options || []).join("\n"),
      correct_answer: q.correct_answer,
      explanation: q.explanation || "",
      category: q.category || "vocabulary",
      lesson_id: q.lesson_id || "",
    });
    setModalOpen(true);
  }

  function openEditSpec(s: AdminSpecItem) {
    setEditingId(s.id);
    setSpecForm({
      title: s.title,
      project_type: s.project_type || "EC",
      difficulty: s.difficulty || "Medium",
      content_jp: s.content_jp,
      content_vi: s.content_vi,
    });
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      if (kind === "vocab") {
        if (editingId) {
          await adminService.updateVocabulary(editingId, vocabForm);
          flash("Đã cập nhật từ vựng.");
        } else {
          await adminService.createVocabulary(vocabForm);
          flash("Đã thêm từ vựng mới.");
        }
      } else if (kind === "quiz") {
        const options = quizForm.optionsText
          .split("\n")
          .map((o) => o.trim())
          .filter(Boolean);
        if (options.length < 2) {
          setError("Vui lòng nhập ít nhất 2 lựa chọn (mỗi dòng 1 lựa chọn).");
          setSaving(false);
          return;
        }
        const payload = {
          question: quizForm.question,
          options,
          correct_answer: quizForm.correct_answer.trim(),
          explanation: quizForm.explanation,
          category: quizForm.category,
          lesson_id: quizForm.lesson_id,
        };
        if (editingId) {
          await adminService.updateQuiz(editingId, payload);
          flash("Đã cập nhật câu hỏi Quiz.");
        } else {
          await adminService.createQuiz(payload);
          flash("Đã thêm câu hỏi Quiz mới.");
        }
      } else {
        if (editingId) {
          await adminService.updateSpec(editingId, specForm);
          flash("Đã cập nhật tài liệu Spec.");
        } else {
          await adminService.createSpec(specForm);
          flash("Đã thêm tài liệu Spec mới.");
        }
      }
      setModalOpen(false);
      await loadData(search);
    } catch {
      setError("Không thể lưu thay đổi. Vui lòng kiểm tra dữ liệu đầu vào.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string, label: string) {
    if (!confirm(`Xác nhận xóa "${label}"?`)) return;
    try {
      if (kind === "vocab") await adminService.deleteVocabulary(id);
      if (kind === "quiz") await adminService.deleteQuiz(id);
      if (kind === "spec") await adminService.deleteSpec(id);
      flash("Đã xóa thành công.");
      await loadData(search);
    } catch {
      setError("Không thể xóa mục này.");
    }
  }

  return (
    <div className="stack">
      {/* Sub-tab Pills + Action Toolbar */}
      <div className="row" style={{ justifyContent: "space-between" }}>
        <div className="row">
          <button
            type="button"
            className={kind === "vocab" ? "selected" : "chip"}
            onClick={() => {
              setKind("vocab");
              setSearch("");
            }}
          >
            <BookText size={15} /> Từ vựng
          </button>
          <button
            type="button"
            className={kind === "quiz" ? "selected" : "chip"}
            onClick={() => {
              setKind("quiz");
              setSearch("");
            }}
          >
            <HelpCircle size={15} /> Câu hỏi Quiz
          </button>
          <button
            type="button"
            className={kind === "spec" ? "selected" : "chip"}
            onClick={() => {
              setKind("spec");
              setSearch("");
            }}
          >
            <FileText size={15} /> Tài liệu Spec IT
          </button>
        </div>

        <button
          type="button"
          className="cta n3-nowrap-btn"
          onClick={openCreate}
        >
          <Plus size={16} /> Thêm mới
        </button>
      </div>

      <section className="panel n3-toolbar">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={
            kind === "vocab"
              ? "Tìm từ, cách đọc, nghĩa, chủ đề..."
              : kind === "quiz"
                ? "Tìm câu hỏi, đáp án, loại..."
                : "Tìm tiêu đề, loại dự án, độ khó..."
          }
          style={{ maxWidth: 360 }}
        />
        <div className="n3-toolbar-right">
          <span className="n3-badge-muted">
            {kind === "vocab"
              ? `${vocabs.length} từ`
              : kind === "quiz"
                ? `${quizzes.length} câu`
                : `${specs.length} tài liệu`}
          </span>
          <button
            type="button"
            className="chip n3-nowrap-btn"
            onClick={() => void loadData(search)}
            disabled={loading}
          >
            <RefreshCw size={14} /> Làm mới
          </button>
        </div>
      </section>

      {error && (
        <section className="panel">
          <p style={{ color: "var(--color-danger)" }}>{error}</p>
        </section>
      )}
      {notice && (
        <section className="panel" style={{ padding: "0.75rem 1.2rem" }}>
          <span className="n3-badge-ok">{notice}</span>
        </section>
      )}

      {/* Data Table */}
      <section className="panel" style={{ padding: 0 }}>
        <div className="n3-table-wrap">
          {kind === "vocab" && (
            <table className="n3-table">
              <thead>
                <tr>
                  <th>Từ vựng</th>
                  <th>Cách đọc</th>
                  <th>Nghĩa tiếng Việt</th>
                  <th>Chủ đề / Loại</th>
                  <th style={{ width: 120, textAlign: "center" }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: "center", padding: "2.2rem" }}>
                      <p>Đang tải danh sách từ vựng...</p>
                    </td>
                  </tr>
                ) : vocabs.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: "center", padding: "2.2rem" }}>
                      <p>Chưa có từ vựng nào khớp.</p>
                    </td>
                  </tr>
                ) : (
                  vocabs.map((v) => (
                    <tr key={v.id}>
                      <td>
                        <div lang="ja" style={{ fontWeight: 750, fontSize: "1.05rem" }}>
                          {v.word}
                        </div>
                      </td>
                      <td lang="ja">{v.pronunciation || "—"}</td>
                      <td>{v.meaning_vi}</td>
                      <td>
                        <div className="row" style={{ gap: 4 }}>
                          {v.category && (
                            <span className="n3-badge-muted">{v.category}</span>
                          )}
                          {v.is_it_term && <span className="n3-badge">IT</span>}
                        </div>
                      </td>
                      <td style={{ textAlign: "center" }}>
                        <div className="row" style={{ justifyContent: "center", gap: 6 }}>
                          <button
                            type="button"
                            className="n3-icon-btn"
                            onClick={() => openEditVocab(v)}
                            title="Sửa"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            className="n3-icon-btn"
                            onClick={() => void handleDelete(v.id, v.word)}
                            title="Xóa"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {kind === "quiz" && (
            <table className="n3-table">
              <thead>
                <tr>
                  <th>Câu hỏi</th>
                  <th>Đáp án đúng</th>
                  <th>Loại</th>
                  <th>Lựa chọn</th>
                  <th style={{ width: 120, textAlign: "center" }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: "center", padding: "2.2rem" }}>
                      <p>Đang tải câu hỏi Quiz...</p>
                    </td>
                  </tr>
                ) : quizzes.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: "center", padding: "2.2rem" }}>
                      <p>Chưa có câu hỏi nào khớp.</p>
                    </td>
                  </tr>
                ) : (
                  quizzes.map((q) => (
                    <tr key={q.id}>
                      <td lang="ja" style={{ fontWeight: 650, maxWidth: 340 }}>
                        {q.question}
                      </td>
                      <td>
                        <span className="n3-badge-ok" lang="ja">
                          {q.correct_answer}
                        </span>
                      </td>
                      <td>
                        <span className="n3-badge-muted">{q.category}</span>
                      </td>
                      <td>{q.options?.length || 0} lựa chọn</td>
                      <td style={{ textAlign: "center" }}>
                        <div className="row" style={{ justifyContent: "center", gap: 6 }}>
                          <button
                            type="button"
                            className="n3-icon-btn"
                            onClick={() => openEditQuiz(q)}
                            title="Sửa"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            className="n3-icon-btn"
                            onClick={() =>
                              void handleDelete(q.id, q.question.slice(0, 30))
                            }
                            title="Xóa"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {kind === "spec" && (
            <table className="n3-table">
              <thead>
                <tr>
                  <th>Tiêu đề tài liệu</th>
                  <th>Loại dự án</th>
                  <th>Độ khó</th>
                  <th>Cập nhật cuối</th>
                  <th style={{ width: 120, textAlign: "center" }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: "center", padding: "2.2rem" }}>
                      <p>Đang tải tài liệu Spec...</p>
                    </td>
                  </tr>
                ) : specs.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: "center", padding: "2.2rem" }}>
                      <p>Chưa có tài liệu Spec nào khớp.</p>
                    </td>
                  </tr>
                ) : (
                  specs.map((s) => (
                    <tr key={s.id}>
                      <td style={{ fontWeight: 700 }}>{s.title}</td>
                      <td>
                        <span className="n3-badge">{s.project_type}</span>
                      </td>
                      <td>
                        <span className="n3-badge-muted">{s.difficulty}</span>
                      </td>
                      <td style={{ fontSize: "0.84rem", opacity: 0.72 }}>
                        {new Date(s.updated_at).toLocaleDateString("vi-VN")}
                      </td>
                      <td style={{ textAlign: "center" }}>
                        <div className="row" style={{ justifyContent: "center", gap: 6 }}>
                          <button
                            type="button"
                            className="n3-icon-btn"
                            onClick={() => openEditSpec(s)}
                            title="Sửa"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            className="n3-icon-btn"
                            onClick={() => void handleDelete(s.id, s.title)}
                            title="Xóa"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* Modal Editor */}
      {modalOpen && (
        <div
          className="admin-modal-backdrop"
          onClick={() => setModalOpen(false)}
        >
          <form
            className="admin-modal"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSave}
          >
            <div className="row" style={{ justifyContent: "space-between" }}>
              <h2>
                {editingId ? "Cập nhật " : "Thêm mới "}
                {kind === "vocab"
                  ? "từ vựng"
                  : kind === "quiz"
                    ? "câu hỏi Quiz"
                    : "tài liệu Spec IT"}
              </h2>
              <button
                type="button"
                className="n3-icon-btn"
                onClick={() => setModalOpen(false)}
                aria-label="Đóng"
              >
                <X size={16} />
              </button>
            </div>

            {kind === "vocab" && (
              <div className="admin-form-grid">
                <div className="admin-form-field">
                  <label>Từ vựng *</label>
                  <input
                    required
                    value={vocabForm.word}
                    onChange={(e) =>
                      setVocabForm({ ...vocabForm, word: e.target.value })
                    }
                    placeholder="VD: 仕様書"
                  />
                </div>
                <div className="admin-form-field">
                  <label>Cách đọc (Furigana)</label>
                  <input
                    value={vocabForm.pronunciation}
                    onChange={(e) =>
                      setVocabForm({
                        ...vocabForm,
                        pronunciation: e.target.value,
                      })
                    }
                    placeholder="VD: しようしょ"
                  />
                </div>
                <div className="admin-form-field full">
                  <label>Nghĩa tiếng Việt *</label>
                  <input
                    required
                    value={vocabForm.meaning_vi}
                    onChange={(e) =>
                      setVocabForm({ ...vocabForm, meaning_vi: e.target.value })
                    }
                    placeholder="VD: Tài liệu đặc tả yêu cầu"
                  />
                </div>
                <div className="admin-form-field">
                  <label>Chủ đề (Category)</label>
                  <input
                    value={vocabForm.category}
                    onChange={(e) =>
                      setVocabForm({ ...vocabForm, category: e.target.value })
                    }
                    placeholder="VD: JLPT N3, Database Specs"
                  />
                </div>
                <div className="admin-form-field">
                  <label>Từ loại</label>
                  <input
                    value={vocabForm.part_of_speech}
                    onChange={(e) =>
                      setVocabForm({
                        ...vocabForm,
                        part_of_speech: e.target.value,
                      })
                    }
                    placeholder="VD: Danh từ, Động từ"
                  />
                </div>
                <div className="admin-form-field full">
                  <label>Câu ví dụ</label>
                  <textarea
                    value={vocabForm.example}
                    onChange={(e) =>
                      setVocabForm({ ...vocabForm, example: e.target.value })
                    }
                    placeholder="Ví dụ tiếng Nhật..."
                  />
                </div>
                <div className="admin-form-field full">
                  <label>Dịch câu ví dụ</label>
                  <input
                    value={vocabForm.example_translation}
                    onChange={(e) =>
                      setVocabForm({
                        ...vocabForm,
                        example_translation: e.target.value,
                      })
                    }
                    placeholder="Dịch nghĩa tiếng Việt..."
                  />
                </div>
                <div className="admin-form-field full">
                  <label
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      cursor: "pointer",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={vocabForm.is_it_term}
                      onChange={(e) =>
                        setVocabForm({
                          ...vocabForm,
                          is_it_term: e.target.checked,
                        })
                      }
                    />
                    Đánh dấu là thuật ngữ IT / BrSE
                  </label>
                </div>
              </div>
            )}

            {kind === "quiz" && (
              <div className="admin-form-grid">
                <div className="admin-form-field full">
                  <label>Câu hỏi *</label>
                  <textarea
                    required
                    value={quizForm.question}
                    onChange={(e) =>
                      setQuizForm({ ...quizForm, question: e.target.value })
                    }
                    placeholder="Nhập nội dung câu hỏi..."
                  />
                </div>
                <div className="admin-form-field full">
                  <label>Các lựa chọn (mỗi dòng 1 lựa chọn) *</label>
                  <textarea
                    required
                    value={quizForm.optionsText}
                    onChange={(e) =>
                      setQuizForm({ ...quizForm, optionsText: e.target.value })
                    }
                    placeholder={"Đáp án A\nĐáp án B\nĐáp án C\nĐáp án D"}
                  />
                </div>
                <div className="admin-form-field">
                  <label>Đáp án đúng (trùng khớp 1 dòng ở trên) *</label>
                  <input
                    required
                    value={quizForm.correct_answer}
                    onChange={(e) =>
                      setQuizForm({
                        ...quizForm,
                        correct_answer: e.target.value,
                      })
                    }
                    placeholder="Đáp án A"
                  />
                </div>
                <div className="admin-form-field">
                  <label>Phân loại</label>
                  <select
                    value={quizForm.category}
                    onChange={(e) =>
                      setQuizForm({ ...quizForm, category: e.target.value })
                    }
                  >
                    <option value="vocabulary">vocabulary</option>
                    <option value="grammar">grammar</option>
                    <option value="reading">reading</option>
                  </select>
                </div>
                <div className="admin-form-field full">
                  <label>Giải thích đáp án</label>
                  <textarea
                    value={quizForm.explanation}
                    onChange={(e) =>
                      setQuizForm({ ...quizForm, explanation: e.target.value })
                    }
                    placeholder="Giải thích lý do chọn đáp án..."
                  />
                </div>
              </div>
            )}

            {kind === "spec" && (
              <div className="admin-form-grid">
                <div className="admin-form-field full">
                  <label>Tiêu đề tài liệu Spec *</label>
                  <input
                    required
                    value={specForm.title}
                    onChange={(e) =>
                      setSpecForm({ ...specForm, title: e.target.value })
                    }
                    placeholder="VD: Đặc tả màn hình đăng nhập EC"
                  />
                </div>
                <div className="admin-form-field">
                  <label>Loại dự án</label>
                  <input
                    value={specForm.project_type}
                    onChange={(e) =>
                      setSpecForm({ ...specForm, project_type: e.target.value })
                    }
                    placeholder="EC / CRM / Fintech"
                  />
                </div>
                <div className="admin-form-field">
                  <label>Độ khó</label>
                  <select
                    value={specForm.difficulty}
                    onChange={(e) =>
                      setSpecForm({ ...specForm, difficulty: e.target.value })
                    }
                  >
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </select>
                </div>
                <div className="admin-form-field full">
                  <label>Nội dung tiếng Nhật *</label>
                  <textarea
                    required
                    value={specForm.content_jp}
                    onChange={(e) =>
                      setSpecForm({ ...specForm, content_jp: e.target.value })
                    }
                    placeholder="Nhập đặc tả bằng tiếng Nhật..."
                  />
                </div>
                <div className="admin-form-field full">
                  <label>Bản dịch tiếng Việt *</label>
                  <textarea
                    required
                    value={specForm.content_vi}
                    onChange={(e) =>
                      setSpecForm({ ...specForm, content_vi: e.target.value })
                    }
                    placeholder="Nhập bản dịch tiếng Việt..."
                  />
                </div>
              </div>
            )}

            <div className="row" style={{ justifyContent: "flex-end" }}>
              <button
                type="button"
                className="chip"
                onClick={() => setModalOpen(false)}
              >
                Hủy
              </button>
              <button type="submit" className="cta" disabled={saving}>
                {saving ? "Đang lưu..." : editingId ? "Lưu thay đổi" : "Tạo mới"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
