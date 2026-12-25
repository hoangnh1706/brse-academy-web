export interface AdminUserItem {
  id: string;
  email: string;
  display_name: string;
  role: "student" | "admin";
  status: "active" | "suspended" | "inactive" | string;
  target_goal: string;
  is_internal: boolean;
  auth_provider: string;
  created_at: string;
  last_login_at: string | null;
  total_xp: number;
  streak_count: number;
  longest_streak: number;
  last_active_date: string | null;
  vocab_count: number;
  kaiwa_minutes: number;
  quiz_attempts: number;
  quiz_avg_score: number;
  days_since_active: number | null;
}

export interface AdminPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface AdminUsersSummary {
  totalUsers: number;
  activeToday: number;
  totalXp: number;
  adminCount: number;
  suspendedCount: number;
  inactiveCount: number;
  internalCount: number;
}

export interface AdminUsersQuery {
  search?: string;
  status?: string;
  role?: string;
  goal?: string;
  engagement?: string;
  includeInternal?: boolean;
  page?: number;
  limit?: number;
}

export interface AdminUsersResponse {
  summary: AdminUsersSummary;
  pagination: AdminPagination;
  users: AdminUserItem[];
}

export interface AdminRetentionBucket {
  eligible: number;
  retained: number;
  rate: number;
}

export interface AdminRetention {
  d1: AdminRetentionBucket;
  d7: AdminRetentionBucket;
  d30: AdminRetentionBucket;
}

export interface AdminOverviewSummary extends AdminUsersSummary {
  totalVocabularies: number;
  totalQuizzes: number;
  totalSpecs: number;
  totalVocabReviews: number;
}

export interface AdminOverviewResponse {
  summary: AdminOverviewSummary;
  retention: AdminRetention;
  topLearners: AdminUserItem[];
  atRiskLearners: AdminUserItem[];
  recentUsers: AdminUserItem[];
}

export interface AdminUserProgressItem {
  id: string;
  vocabulary_id: string;
  word: string;
  pronunciation: string;
  meaning_vi: string;
  category: string;
  repetition_count: number;
  interval_days: number;
  next_review_date: string | null;
  last_reviewed_at: string | null;
}

export interface AdminSkillProgress {
  vocabLearned: number;
  vocabMastered: number;
  vocabDueToday: number;
  totalVocabPool: number;
  itVocabLearned: number;
  totalItVocabPool: number;
  quizAttempts: number;
  quizAvgScore: number;
  kaiwaMinutes: number;
  jlptPercent: number;
  brsePercent: number;
}

export interface AdminActivityEvent {
  id: string;
  type: "vocab_review" | "login";
  timestamp: string;
  title: string;
  meta: string;
}

export interface AdminUserDetailResponse {
  user: AdminUserItem;
  skillProgress: AdminSkillProgress;
  recentActivities: AdminActivityEvent[];
  recentProgress: AdminUserProgressItem[];
}

export interface AdminUpdateUserPayload {
  role?: "student" | "admin";
  status?: "active" | "suspended" | "inactive";
  target_goal?: string;
  is_internal?: boolean;
}

export interface AdminAdjustStatsPayload {
  total_xp?: number;
  streak_count?: number;
  longest_streak?: number;
  kaiwa_minutes?: number;
  quiz_attempts?: number;
  quiz_avg_score?: number;
}

export interface AdminResetPasswordResponse {
  email: string;
  temporaryPassword: string;
}

export interface AdminReminderRecipient {
  id: string;
  email: string;
  display_name: string;
}

export interface AdminReminderResponse {
  sentCount: number;
  title: string;
  message: string;
  recipients: AdminReminderRecipient[];
}

export interface AdminAuditLogItem {
  id: string;
  actor_id: string;
  actor_email: string;
  action: string;
  target_type: string;
  target_label: string;
  details: string | null;
  created_at: string;
}

export interface AdminAuditLogsResponse {
  pagination: AdminPagination;
  items: AdminAuditLogItem[];
}

export interface AdminVocabularyItem {
  id: string;
  word: string;
  language: string;
  meaning_vi: string;
  meaning_en?: string | null;
  meaning_ja?: string | null;
  pronunciation?: string | null;
  part_of_speech?: string | null;
  example?: string | null;
  example_translation?: string | null;
  is_it_term: boolean;
  category?: string | null;
  created_at: string;
}

export interface AdminVocabularyPayload {
  word: string;
  meaning_vi: string;
  language?: string;
  meaning_en?: string;
  meaning_ja?: string;
  pronunciation?: string;
  part_of_speech?: string;
  example?: string;
  example_translation?: string;
  is_it_term?: boolean;
  category?: string;
}

export interface AdminQuizItem {
  id: string;
  lesson_id?: string | null;
  question: string;
  options: string[];
  correct_answer: string;
  explanation?: string | null;
  category: string;
  created_at: string;
}

export interface AdminQuizPayload {
  question: string;
  options: string[];
  correct_answer: string;
  explanation?: string;
  category?: string;
  lesson_id?: string;
}

export interface AdminSpecItem {
  id: string;
  title: string;
  content_jp: string;
  content_vi: string;
  project_type: string;
  difficulty: string;
  created_at: string;
  updated_at: string;
}

export interface AdminSpecPayload {
  title: string;
  content_jp: string;
  content_vi: string;
  project_type?: string;
  difficulty?: string;
}

export interface AdminSystemResponse {
  dbStatus: "connected" | "error";
  dbLatencyMs: number;
  runtime: {
    nodeVersion: string;
    platform: string;
    uptimeSeconds: number;
  };
  config: {
    adminEmails: string[];
    googleAuthConfigured: boolean;
    geminiConfigured: boolean;
    corsOrigin: string;
  };
  tableCounts: {
    users: number;
    vocabularies: number;
    quizzes: number;
    specs: number;
    vocabProgress: number;
    auditLogs: number;
  };
  auditLogs: AdminAuditLogItem[];
}
