import apiClient from "./apiClient";
import { LoginDto, RegisterDto, AuthResponse } from "@/types/auth";

export const authService = {
  login: async (data: LoginDto): Promise<AuthResponse> => {
    try {
      const response = await apiClient.post<AuthResponse>('/auth/login', data);
      return response.data;
    } catch (error) {
      console.error("Login error:", error);
      throw error;
    }
  },

  register: async (data: RegisterDto): Promise<AuthResponse> => {
    try {
      const response = await apiClient.post<AuthResponse>('/auth/register', data);
      return response.data;
    } catch (error) {
      console.error("Register error:", error);
      throw error;
    }
  },

  googleLogin: async (credential: string): Promise<AuthResponse> => {
    try {
      const response = await apiClient.post<AuthResponse>('/auth/google', { credential });
      return response.data;
    } catch (error) {
      console.error("Google login error:", error);
      throw error;
    }
  }
};
