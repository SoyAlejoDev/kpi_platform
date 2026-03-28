import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { authService } from '@/services/authService';

interface User {
  id: number;
  email: string;
  nombre: string;
  unidad_operativa_id: number | null;
  rol: string;
}

interface AuthState {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  
  login: (email: string, password: string, captchaToken?: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshToken: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      login: async (email, password, captchaToken) => {
        set({ isLoading: true, error: null });
        try {
          const response = await authService.login(email, password, captchaToken);
          set({
            accessToken: response.data.access_token,
            isAuthenticated: true,
            isLoading: false
          });
          // Load user after login
          const userResponse = await authService.getCurrentUser();
          set({ user: userResponse.data });
        } catch (error: any) {
          set({ 
            error: error.response?.data?.message || 'Login fallido',
            isLoading: false 
          });
          throw error;
        }
      },

      logout: async () => {
        try {
          await authService.logout();
        } finally {
          set({
            user: null,
            accessToken: null,
            isAuthenticated: false
          });
        }
      },

      refreshToken: async () => {
        try {
          const response = await authService.refreshToken();
          set({ accessToken: response.data.access_token });
        } catch {
          get().logout();
        }
      },

      clearError: () => set({ error: null })
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({ 
        accessToken: state.accessToken,
        user: state.user,
        isAuthenticated: state.isAuthenticated 
      })
    }
  )
);
