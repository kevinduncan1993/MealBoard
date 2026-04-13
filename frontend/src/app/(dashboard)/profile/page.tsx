'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, useEffect, useRef } from 'react';
import { usersApi } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { DietaryProfile } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Trophy, Flame, Save, Camera } from 'lucide-react';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

const ALLERGEN_OPTIONS = ['gluten', 'dairy', 'nuts', 'eggs', 'soy', 'shellfish', 'fish', 'sesame'];
const PREFERENCE_OPTIONS = ['vegan', 'vegetarian', 'keto', 'paleo', 'low-carb', 'Mediterranean'];

const BADGE_ICONS: Record<string, string> = {
  first_recipe: '👨‍🍳',
  streak_7: '🔥',
  streak_30: '🏆',
  cuisine_explorer: '🌍',
  budget_master: '💰',
  social_chef: '⭐',
  meal_planner: '📅',
};

export default function ProfilePage() {
  const { user, setUser } = useAuthStore();
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);

  const { data: profile } = useQuery({
    queryKey: ['me'],
    queryFn: usersApi.me,
  });

  const [allergies, setAllergies] = useState<string[]>([]);
  const [preferences, setPreferences] = useState<string[]>([]);
  const [calorieGoal, setCalorieGoal] = useState('');
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);

  useEffect(() => {
    if (profile) {
      setAllergies(profile.dietary_profile.allergies || []);
      setPreferences(profile.dietary_profile.preferences || []);
      setCalorieGoal(profile.dietary_profile.calorie_goal?.toString() || '');
      setUser(profile);
    }
  }, [profile, setUser]);

  const updateMutation = useMutation({
    mutationFn: (data: DietaryProfile) => usersApi.updateDietary(data),
    onSuccess: (updated) => {
      setUser(updated);
      queryClient.setQueryData(['me'], updated);
    },
  });

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarPreview(URL.createObjectURL(file));
    setAvatarUploading(true);
    try {
      const fd = new FormData();
      fd.append('avatar', file);
      const updated = await usersApi.uploadAvatar(fd);
      setUser(updated);
      queryClient.setQueryData(['me'], updated);
      setAvatarPreview(null); // clear preview — the real URL is now in user.avatar_url
    } catch {
      setAvatarPreview(null);
    } finally {
      setAvatarUploading(false);
    }
  };

  const avatarSrc = avatarPreview
    ?? (profile?.avatar_url
      ? (profile.avatar_url.startsWith('http') ? profile.avatar_url : `${BASE_URL}${profile.avatar_url}`)
      : null);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Profile</h1>
        <p className="text-muted-foreground">Manage your preferences and account</p>
      </div>

      {/* User info */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-4">
            {/* Avatar with upload button */}
            <div className="relative flex-shrink-0">
              <div className="w-20 h-20 rounded-full overflow-hidden bg-primary/20 flex items-center justify-center">
                {avatarSrc ? (
                  <img src={avatarSrc} alt="avatar" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-3xl font-bold text-primary">
                    {user?.username?.[0]?.toUpperCase()}
                  </span>
                )}
              </div>
              <button
                onClick={() => fileRef.current?.click()}
                disabled={avatarUploading}
                className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-md hover:bg-primary/90 transition-colors"
              >
                {avatarUploading ? (
                  <div className="w-3 h-3 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Camera className="h-3.5 w-3.5" />
                )}
              </button>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
            </div>

            <div className="flex-1">
              <h2 className="text-xl font-bold">@{user?.username}</h2>
              <p className="text-muted-foreground">{user?.email}</p>
              <p className="text-xs text-muted-foreground mt-1">Click the camera icon to change your photo</p>
            </div>

            <div className="flex items-center gap-2 text-orange-500">
              <Flame className="h-5 w-5" />
              <span className="font-bold">{profile?.cooking_streak || 0}</span>
              <span className="text-sm text-muted-foreground">day streak</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Achievements */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-yellow-500" />
            Achievements
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {Object.entries(BADGE_ICONS).map(([type, emoji]) => (
              <div key={type} className="p-3 rounded-lg border text-center opacity-40">
                <div className="text-2xl mb-1">{emoji}</div>
                <p className="text-xs font-medium capitalize">{type.replace(/_/g, ' ')}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Dietary Profile */}
      <Card>
        <CardHeader>
          <CardTitle>Dietary Profile</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div>
            <Label className="mb-2 block">Allergies & Restrictions</Label>
            <div className="flex flex-wrap gap-2">
              {ALLERGEN_OPTIONS.map((item) => (
                <button
                  key={item}
                  onClick={() => setAllergies((prev) => prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item])}
                  className={`px-3 py-1 rounded-full text-sm border transition-colors ${
                    allergies.includes(item)
                      ? 'bg-destructive/10 text-destructive border-destructive/30'
                      : 'border-input hover:border-destructive/50'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div>
            <Label className="mb-2 block">Dietary Preferences</Label>
            <div className="flex flex-wrap gap-2">
              {PREFERENCE_OPTIONS.map((item) => (
                <button
                  key={item}
                  onClick={() => setPreferences((prev) => prev.includes(item) ? prev.filter((p) => p !== item) : [...prev, item])}
                  className={`px-3 py-1 rounded-full text-sm border transition-colors ${
                    preferences.includes(item)
                      ? 'bg-primary/10 text-primary border-primary/30'
                      : 'border-input hover:border-primary/50'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 max-w-xs">
            <Label>Daily Calorie Goal</Label>
            <Input
              type="number"
              placeholder="e.g. 2000"
              value={calorieGoal}
              onChange={(e) => setCalorieGoal(e.target.value)}
            />
          </div>

          <Button
            onClick={() => updateMutation.mutate({ allergies, preferences, calorie_goal: calorieGoal ? parseInt(calorieGoal) : null })}
            disabled={updateMutation.isPending}
            className="gap-2"
          >
            <Save className="h-4 w-4" />
            {updateMutation.isPending ? 'Saving...' : 'Save Profile'}
          </Button>
          {updateMutation.isSuccess && <p className="text-sm text-green-600">Profile saved!</p>}
        </CardContent>
      </Card>
    </div>
  );
}
