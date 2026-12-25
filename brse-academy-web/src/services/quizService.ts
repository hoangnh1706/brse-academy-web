import apiClient from "./apiClient";

export interface QuickQuiz {
  id: string;
  question: string;
  options: string[];
  correct_answer: string;
}
export interface HarnessQuiz extends QuickQuiz {
  vocab_id: string;
  progress_id: string;
  type: string;
}

export const quizService = {
  async getQuickQuiz(): Promise<QuickQuiz[]> {
    return (await apiClient.get<QuickQuiz[]>("/quizzes/random?limit=5")).data;
  },
  getHarnessReviewQuizzes: async (
    limit: number = 10,
  ): Promise<HarnessQuiz[]> => {
    try {
      const response = await apiClient.get<HarnessQuiz[]>(
        `/quizzes/harness-review?limit=${limit}`,
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  submitHarnessQuiz: async (
    results: { progress_id: string; isCorrect: boolean }[],
  ): Promise<{ success: boolean; updatedCount: number }> => {
    try {
      const response = await apiClient.post(`/quizzes/harness-submit`, {
        results,
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },
};
