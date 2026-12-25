import apiClient from "./apiClient";

export const flashcardService = {
  reviewFlashcard: async (vocabId: string, quality: number): Promise<void> => {
    try {
      await apiClient.post('/flashcards/review', { vocabId, quality });
    } catch (error) {
      throw error;
    }
  },
  
  getTodayFlashcards: async (): Promise<any[]> => {
    try {
      const response = await apiClient.get('/flashcards/today');
      return response.data;
    } catch (error) {
      throw error;
    }
  }
};
