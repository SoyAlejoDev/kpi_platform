import { api } from './api';

interface LoginResponse {
  data: {
    access_token: string;
    expires_in: number;
    token_type: string;
  };
}

interface User {
  id: number;
  email: string;
  nombre: string;
  unidad_operativa_id: number | null;
  rol: string;
}

export const authService = {
  login: async (email: string, password: string, captchaToken?: string) => {
    const response = await api.post<LoginResponse>('/auth/login', {
      email,
      password,
      captcha_token: captchaToken
    });
    return response.data;
  },

  register: async (data: {
    email: string;
    password: string;
    nombre: string;
    unidad_operativa_id?: number;
  }) => {
    const response = await api.post('/auth/register', data);
    return response.data;
  },

  logout: async () => {
    const response = await api.post('/auth/logout');
    return response.data;
  },

  refreshToken: async () => {
    const response = await api.post('/auth/refresh');
    return response.data;
  },

  getCurrentUser: async () => {
    const response = await api.get<{ data: User }>('/auth/me');
    return response.data;
  }
};
