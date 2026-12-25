import apiClient from "./apiClient";
import type {
  AdminAdjustStatsPayload,
  AdminAuditLogsResponse,
  AdminOverviewResponse,
  AdminQuizItem,
  AdminQuizPayload,
  AdminReminderResponse,
  AdminResetPasswordResponse,
  AdminSpecItem,
  AdminSpecPayload,
  AdminSystemResponse,
  AdminUpdateUserPayload,
  AdminUserDetailResponse,
  AdminUsersQuery,
  AdminUsersResponse,
  AdminVocabularyItem,
  AdminVocabularyPayload,
} from "@/admin/types";

export type { AdminUserItem, AdminUsersResponse } from "@/admin/types";

function serializeUserQuery(params: AdminUsersQuery = {}) {
  const q: Record<string, string | number> = {};
  if (params.search?.trim()) q.search = params.search.trim();
  if (params.status && params.status !== "all") q.status = params.status;
  if (params.role && params.role !== "all") q.role = params.role;
  if (params.goal && params.goal !== "all") q.goal = params.goal;
  if (params.engagement && params.engagement !== "all") {
    q.engagement = params.engagement;
  }
  q.includeInternal = params.includeInternal ? "true" : "false";
  if (params.page) q.page = params.page;
  if (params.limit) q.limit = params.limit;
  return q;
}

export const adminService = {
  getOverview: async (
    includeInternal = false,
  ): Promise<AdminOverviewResponse> => {
    const res = await apiClient.get<AdminOverviewResponse>("/admin/overview", {
      params: { includeInternal: includeInternal ? "true" : "false" },
    });
    return res.data;
  },

  getUsers: async (params: AdminUsersQuery = {}): Promise<AdminUsersResponse> => {
    const res = await apiClient.get<AdminUsersResponse>("/admin/users", {
      params: serializeUserQuery(params),
    });
    return res.data;
  },

  exportUsersCsv: async (params: AdminUsersQuery = {}): Promise<void> => {
    const res = await apiClient.get<Blob>("/admin/users/export", {
      params: serializeUserQuery(params),
      responseType: "blob",
    });
    const url = window.URL.createObjectURL(res.data);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "brsego-users.csv");
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },

  getUserDetail: async (id: string): Promise<AdminUserDetailResponse> => {
    const res = await apiClient.get<AdminUserDetailResponse>(
      `/admin/users/${id}`,
    );
    return res.data;
  },

  updateUser: async (id: string, payload: AdminUpdateUserPayload) => {
    const res = await apiClient.patch(`/admin/users/${id}`, payload);
    return res.data;
  },

  adjustUserStats: async (id: string, payload: AdminAdjustStatsPayload) => {
    const res = await apiClient.patch(`/admin/users/${id}/stats`, payload);
    return res.data;
  },

  resetUserPassword: async (
    id: string,
    new_password?: string,
  ): Promise<AdminResetPasswordResponse> => {
    const res = await apiClient.post<AdminResetPasswordResponse>(
      `/admin/users/${id}/reset-password`,
      new_password?.trim() ? { new_password: new_password.trim() } : {},
    );
    return res.data;
  },

  deleteUser: async (
    id: string,
  ): Promise<{ deleted: boolean; id: string; email: string }> => {
    const res = await apiClient.delete<{
      deleted: boolean;
      id: string;
      email: string;
    }>(`/admin/users/${id}`);
    return res.data;
  },

  sendReminder: async (payload: {
    user_ids: string[];
    title: string;
    message: string;
  }): Promise<AdminReminderResponse> => {
    const res = await apiClient.post<AdminReminderResponse>(
      "/admin/reminders",
      payload,
    );
    return res.data;
  },

  getAuditLogs: async (
    page = 1,
    limit = 20,
    search?: string,
  ): Promise<AdminAuditLogsResponse> => {
    const res = await apiClient.get<AdminAuditLogsResponse>(
      "/admin/audit-logs",
      {
        params: {
          page,
          limit,
          ...(search?.trim() ? { search: search.trim() } : {}),
        },
      },
    );
    return res.data;
  },

  // Vocabularies
  getVocabularies: async (search?: string): Promise<AdminVocabularyItem[]> => {
    const res = await apiClient.get<AdminVocabularyItem[]>(
      "/admin/vocabularies",
      { params: search ? { search } : undefined },
    );
    return res.data;
  },
  createVocabulary: async (
    payload: AdminVocabularyPayload,
  ): Promise<AdminVocabularyItem> => {
    const res = await apiClient.post<AdminVocabularyItem>(
      "/admin/vocabularies",
      payload,
    );
    return res.data;
  },
  updateVocabulary: async (
    id: string,
    payload: Partial<AdminVocabularyPayload>,
  ): Promise<AdminVocabularyItem> => {
    const res = await apiClient.patch<AdminVocabularyItem>(
      `/admin/vocabularies/${id}`,
      payload,
    );
    return res.data;
  },
  deleteVocabulary: async (id: string): Promise<{ deleted: boolean }> => {
    const res = await apiClient.delete<{ deleted: boolean }>(
      `/admin/vocabularies/${id}`,
    );
    return res.data;
  },

  // Quizzes
  getQuizzes: async (search?: string): Promise<AdminQuizItem[]> => {
    const res = await apiClient.get<AdminQuizItem[]>("/admin/quizzes", {
      params: search ? { search } : undefined,
    });
    return res.data;
  },
  createQuiz: async (payload: AdminQuizPayload): Promise<AdminQuizItem> => {
    const res = await apiClient.post<AdminQuizItem>("/admin/quizzes", payload);
    return res.data;
  },
  updateQuiz: async (
    id: string,
    payload: Partial<AdminQuizPayload>,
  ): Promise<AdminQuizItem> => {
    const res = await apiClient.patch<AdminQuizItem>(
      `/admin/quizzes/${id}`,
      payload,
    );
    return res.data;
  },
  deleteQuiz: async (id: string): Promise<{ deleted: boolean }> => {
    const res = await apiClient.delete<{ deleted: boolean }>(
      `/admin/quizzes/${id}`,
    );
    return res.data;
  },

  // Specs
  getSpecs: async (search?: string): Promise<AdminSpecItem[]> => {
    const res = await apiClient.get<AdminSpecItem[]>("/admin/specs", {
      params: search ? { search } : undefined,
    });
    return res.data;
  },
  createSpec: async (payload: AdminSpecPayload): Promise<AdminSpecItem> => {
    const res = await apiClient.post<AdminSpecItem>("/admin/specs", payload);
    return res.data;
  },
  updateSpec: async (
    id: string,
    payload: Partial<AdminSpecPayload>,
  ): Promise<AdminSpecItem> => {
    const res = await apiClient.patch<AdminSpecItem>(
      `/admin/specs/${id}`,
      payload,
    );
    return res.data;
  },
  deleteSpec: async (id: string): Promise<{ deleted: boolean }> => {
    const res = await apiClient.delete<{ deleted: boolean }>(
      `/admin/specs/${id}`,
    );
    return res.data;
  },

  // System
  getSystemStatus: async (): Promise<AdminSystemResponse> => {
    const res = await apiClient.get<AdminSystemResponse>("/admin/system");
    return res.data;
  },
};
