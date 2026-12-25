import apiClient from "./apiClient";

export interface AiExplanation {
  term: string;
  context: string;
  explanation: {
    meaning_vi: string;
    meaning_en: string;
    romaji: string;
    grammar_structure: string;
    technical_context: string;
    example_usage: string;
  };
}

export const aiService = {
  explainSpecTerm: async (
    term: string,
    contextSentence: string,
    locale: string,
  ): Promise<AiExplanation> => {
    try {
      const response = await apiClient.post<AiExplanation>(
        "/ai/explain-spec",
        {
          term,
          contextSentence,
          locale,
        },
        { timeout: 45000 },
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  },
};
