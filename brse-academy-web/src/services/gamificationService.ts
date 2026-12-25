import apiClient from "./apiClient";

export interface GamificationStats {
  user_id: string;
  total_xp: number;
  streak_count: number;
  longest_streak: number;
  last_active_date: string;
}

export const gamificationService = {
  getStats: async (): Promise<GamificationStats> => {
    try {
      const response = await apiClient.get<GamificationStats>('/gamification/stats');
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  addXp: async (xp: number): Promise<GamificationStats> => {
    try {
      const response = await apiClient.post<GamificationStats>('/gamification/add-xp', { xp });
      return response.data;
    } catch (error) {
      throw error;
    }
  }
};
