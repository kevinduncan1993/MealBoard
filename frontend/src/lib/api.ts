const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

class ApiClient {
  private getToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('access_token');
  }

  private async request<T>(
    path: string,
    options: RequestInit = {}
  ): Promise<T> {
    const token = this.getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });

    if (res.status === 401) {
      // Try refresh
      const refreshed = await this.tryRefresh();
      if (refreshed) {
        headers['Authorization'] = `Bearer ${this.getToken()}`;
        const retry = await fetch(`${BASE_URL}${path}`, { ...options, headers });
        if (!retry.ok) throw new ApiError(retry.status, await retry.json());
        return retry.json();
      }
      throw new ApiError(401, { error: 'Unauthorized' });
    }

    if (!res.ok) {
      const body = await res.json().catch(() => ({ error: 'Request failed' }));
      throw new ApiError(res.status, body);
    }

    if (res.status === 204) return undefined as T;
    return res.json();
  }

  private async tryRefresh(): Promise<boolean> {
    const refreshToken = localStorage.getItem('refresh_token');
    if (!refreshToken) return false;
    try {
      const res = await fetch(`${BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
      if (!res.ok) return false;
      const { accessToken, refreshToken: newRefresh } = await res.json();
      localStorage.setItem('access_token', accessToken);
      localStorage.setItem('refresh_token', newRefresh);
      return true;
    } catch {
      return false;
    }
  }

  get<T>(path: string) { return this.request<T>(path); }
  post<T>(path: string, body?: unknown) {
    return this.request<T>(path, { method: 'POST', body: body ? JSON.stringify(body) : undefined });
  }
  patch<T>(path: string, body?: unknown) {
    return this.request<T>(path, { method: 'PATCH', body: body ? JSON.stringify(body) : undefined });
  }
  delete<T>(path: string) { return this.request<T>(path, { method: 'DELETE' }); }
}

export class ApiError extends Error {
  constructor(public status: number, public body: { error?: string; details?: unknown }) {
    super(body.error || 'API Error');
  }
}

export const api = new ApiClient();

// Typed API methods
export const authApi = {
  register: (data: { email: string; username: string; password: string }) =>
    api.post<{ user: import('@/types').User; accessToken: string; refreshToken: string }>('/auth/register', data),
  login: (data: { email: string; password: string }) =>
    api.post<{ user: import('@/types').User; accessToken: string; refreshToken: string }>('/auth/login', data),
  refresh: (refreshToken: string) =>
    api.post<{ accessToken: string; refreshToken: string }>('/auth/refresh', { refreshToken }),
  logout: (userId: string) => api.post('/auth/logout', { userId }),
};

export const usersApi = {
  me: () => api.get<import('@/types').User>('/users/me'),
  updateDietary: (profile: import('@/types').DietaryProfile) =>
    api.patch<import('@/types').User>('/users/me/dietary-profile', profile),
  uploadAvatar: (formData: FormData) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
    return fetch(`${BASE_URL}/users/me/avatar`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    }).then((r) => r.json()) as Promise<import('@/types').User>;
  },
};

export const circlesApi = {
  list: () => api.get<import('@/types').Circle[]>('/circles'),
  create: (data: { name: string; description?: string; weekly_budget?: number }) =>
    api.post<import('@/types').Circle>('/circles', data),
  get: (id: string) => api.get<import('@/types').Circle>(`/circles/${id}`),
  update: (id: string, data: Partial<import('@/types').Circle>) =>
    api.patch<import('@/types').Circle>(`/circles/${id}`, data),
  delete: (id: string) => api.delete(`/circles/${id}`),
  join: (invite_code: string) => api.post<import('@/types').Circle>('/circles/join', { invite_code }),
  regenerateInvite: (id: string) =>
    api.post<{ invite_code: string }>(`/circles/${id}/regenerate-invite`),
  members: (id: string) => api.get<import('@/types').CircleMember[]>(`/circles/${id}/members`),
};

export const recipesApi = {
  list: (params?: { search?: string; tags?: string; limit?: number; offset?: number }) => {
    const q = new URLSearchParams(params as Record<string, string>).toString();
    return api.get<import('@/types').Recipe[]>(`/recipes${q ? `?${q}` : ''}`);
  },
  mine: () => api.get<import('@/types').Recipe[]>('/recipes/mine'),
  suggestions: (circleId?: string) =>
    api.get<import('@/types').Recipe[]>(`/recipes/suggestions${circleId ? `?circle_id=${circleId}` : ''}`),
  random: () => api.get<import('@/types').Recipe>('/recipes/random'),
  recipeOfWeek: () => api.get<{ leaderboard: import('@/types').RecipeOfWeekEntry[]; userVote: string | null; weekStart: string }>('/recipes/recipe-of-week'),
  voteRecipeOfWeek: (recipe_id: string) => api.post<{ leaderboard: import('@/types').RecipeOfWeekEntry[]; userVote: string; weekStart: string }>('/recipes/recipe-of-week/vote', { recipe_id }),
  get: (id: string) => api.get<import('@/types').Recipe>(`/recipes/${id}`),
  create: (data: Partial<import('@/types').Recipe>) => api.post<import('@/types').Recipe>('/recipes', data),
  update: (id: string, data: Partial<import('@/types').Recipe>) =>
    api.patch<import('@/types').Recipe>(`/recipes/${id}`, data),
  delete: (id: string) => api.delete(`/recipes/${id}`),
};

export const mealsApi = {
  slots: (circleId: string, weekStart?: string) =>
    api.get<import('@/types').MealSlot[]>(`/meals/circles/${circleId}/slots${weekStart ? `?week_start=${weekStart}` : ''}`),
  createSlot: (circleId: string, data: { date: string; meal_type: string; voting_deadline?: string }) =>
    api.post<import('@/types').MealSlot>(`/meals/circles/${circleId}/slots`, data),
  deleteSlot: (circleId: string, slotId: string) =>
    api.delete(`/meals/circles/${circleId}/slots/${slotId}`),
  proposals: (slotId: string) =>
    api.get<import('@/types').Proposal[]>(`/meals/slots/${slotId}/proposals`),
  propose: (slotId: string, recipeId: string) =>
    api.post<import('@/types').Proposal>(`/meals/slots/${slotId}/propose`, { recipe_id: recipeId }),
  confirm: (slotId: string, recipeId: string) =>
    api.post<import('@/types').MealSlot>(`/meals/slots/${slotId}/confirm`, { recipe_id: recipeId }),
};

export const votesApi = {
  cast: (data: { proposal_id: string; slot_id: string; vote_type: string; rank_position?: number }) =>
    api.post<{ vote: import('@/types').Vote; tally: Record<string, import('@/types').TallyResult> }>('/votes', data),
  results: (slotId: string) =>
    api.get<{ votes: import('@/types').Vote[]; tally: Record<string, import('@/types').TallyResult>; user_votes: import('@/types').Vote[]; proposals: import('@/types').Proposal[] }>(`/votes/slots/${slotId}`),
};

export const groceryApi = {
  list: (circleId: string, weekStart?: string, regenerate?: boolean) => {
    const params = new URLSearchParams();
    if (weekStart) params.set('week_start', weekStart);
    if (regenerate) params.set('regenerate', 'true');
    const q = params.toString();
    return api.get<import('@/types').GroceryItem[]>(`/grocery/circles/${circleId}/grocery${q ? `?${q}` : ''}`);
  },
  checkItem: (circleId: string, itemId: string, isChecked: boolean) =>
    api.patch<import('@/types').GroceryItem>(`/grocery/circles/${circleId}/grocery/${itemId}`, { is_checked: isChecked }),
  pantry: (circleId: string) =>
    api.get<import('@/types').PantryItem[]>(`/grocery/circles/${circleId}/pantry`),
  addPantry: (circleId: string, data: Partial<import('@/types').PantryItem>) =>
    api.post<import('@/types').PantryItem>(`/grocery/circles/${circleId}/pantry`, data),
  updatePantry: (circleId: string, itemId: string, data: Partial<import('@/types').PantryItem>) =>
    api.patch<import('@/types').PantryItem>(`/grocery/circles/${circleId}/pantry/${itemId}`, data),
  deletePantry: (circleId: string, itemId: string) =>
    api.delete(`/grocery/circles/${circleId}/pantry/${itemId}`),
};

export const feedApi = {
  trending: () => api.get<import('@/types').Recipe[]>('/feed/trending'),
  recent: () => api.get<import('@/types').Recipe[]>('/feed/recent'),
};

export const socialApi = {
  posts: () => api.get<import('@/types').Post[]>('/social/posts'),
  createPost: (formData: FormData) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
    return fetch(`${BASE_URL}/social/posts`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    }).then((r) => r.json()) as Promise<import('@/types').Post>;
  },
  deletePost: (id: string) => api.delete(`/social/posts/${id}`),
  likePost: (id: string) => api.post<{ liked: boolean; like_count: number }>(`/social/posts/${id}/like`),
  comments: (postId: string) => api.get<import('@/types').PostComment[]>(`/social/posts/${postId}/comments`),
  addComment: (postId: string, content: string) => api.post<import('@/types').PostComment>(`/social/posts/${postId}/comments`, { content }),
  deleteComment: (postId: string, commentId: string) => api.delete(`/social/posts/${postId}/comments/${commentId}`),
};

export const messagesApi = {
  users: () => api.get<Array<{ id: string; username: string; avatar_url: string | null }>>('/messages/users'),
  conversations: () => api.get<import('@/types').Conversation[]>('/messages/conversations'),
  thread: (userId: string) => api.get<import('@/types').Message[]>(`/messages/${userId}`),
  send: (userId: string, content: string) => api.post<import('@/types').Message>(`/messages/${userId}`, { content }),
};

export const billingApi = {
  status: () => api.get<{ subscription_status: string; trial_ends_at: string | null }>('/billing/status'),
  checkout: () => api.post<{ url: string }>('/billing/checkout'),
  portal: () => api.post<{ url: string }>('/billing/portal'),
};

export const favoritesApi = {
  list: () => api.get<import('@/types').Recipe[]>('/recipes/favorites/list'),
  toggle: (recipeId: string) => api.post<{ favorited: boolean }>(`/recipes/${recipeId}/favorite`),
  check: (recipeId: string) => api.get<{ favorited: boolean }>(`/recipes/${recipeId}/favorite`),
};
