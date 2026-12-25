import apiClient from './apiClient';

export interface SpecDocument {
  id: string;
  title: string;
  content_jp: string;
  content_vi: string;
  project_type: string;
  difficulty: string;
  created_at: string;
  updated_at: string;
}

export const specService = {
  getAllSpecs: async (): Promise<SpecDocument[]> => {
    try {
      const response = await apiClient.get('/specs');
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  getSpecById: async (id: string): Promise<SpecDocument> => {
    try {
      const response = await apiClient.get(`/specs/${id}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },
};
