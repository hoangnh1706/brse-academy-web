import { Vocab } from "@/types/vocab";
import apiClient from "./apiClient";

export const vocabService = {
  getVocabularies: async (search?: string): Promise<Vocab[]> => {
    try {
      const response = await apiClient.get<Vocab[]>("/vocab", {
        params: { search },
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  saveFromSpec: async (payload: {
    word: string;
    example: string;
    meaning_vi?: string;
  }): Promise<{ vocab: Vocab }> => {
    try {
      const response = await apiClient.post("/vocab/save-from-spec", payload);
      return response.data;
    } catch (error) {
      throw error;
    }
  },
};
