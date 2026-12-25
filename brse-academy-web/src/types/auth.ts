export interface User {
  id: string;
  email: string;
  name: string;
  role: 'student' | 'admin';
  xp: number;
  streak: number;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface LoginDto {
  email: string;
  password?: string;
}

export interface RegisterDto {
  email: string;
  name: string;
  password?: string;
}
