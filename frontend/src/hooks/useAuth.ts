'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { authApi } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';

export function useAuth() {
  const { login, logout, user, isAuthenticated } = useAuthStore();
  const router = useRouter();

  const loginMutation = useMutation({
    mutationFn: authApi.login,
    onSuccess: (data) => {
      login(data.user, data.accessToken, data.refreshToken);
      router.push('/circles');
    },
  });

  const registerMutation = useMutation({
    mutationFn: authApi.register,
    onSuccess: (data) => {
      login(data.user, data.accessToken, data.refreshToken);
      router.push('/circles');
    },
  });

  const logoutAction = () => {
    if (user) authApi.logout(user.id).catch(() => {});
    logout();
    router.push('/login');
  };

  return {
    user,
    isAuthenticated,
    loginMutation,
    registerMutation,
    logoutAction,
  };
}
