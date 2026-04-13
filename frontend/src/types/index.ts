export interface User {
  id: string;
  email: string;
  username: string;
  avatar_url: string | null;
  dietary_profile: DietaryProfile;
  cooking_streak: number;
  last_cooked_at: string | null;
  created_at: string;
}

export interface DietaryProfile {
  allergies: string[];
  preferences: string[];
  calorie_goal: number | null;
}

export interface Circle {
  id: string;
  name: string;
  description: string | null;
  invite_code: string;
  owner_id: string;
  weekly_budget: string | null;
  settings: Record<string, unknown>;
  created_at: string;
  members?: CircleMember[];
}

export interface CircleMember {
  circle_id: string;
  user_id: string;
  role: 'owner' | 'admin' | 'member';
  joined_at: string;
  username: string;
  email: string;
  avatar_url: string | null;
  dietary_profile: DietaryProfile;
}

export interface Ingredient {
  name: string;
  quantity: number;
  unit: string;
}

export interface Recipe {
  id: string;
  author_id: string;
  title: string;
  description: string | null;
  image_url: string | null;
  ingredients: Ingredient[];
  steps: string[];
  nutrition: Record<string, number>;
  dietary_tags: string[];
  cuisine_type: string | null;
  prep_time_minutes: number | null;
  cook_time_minutes: number | null;
  servings: number;
  estimated_cost: string | null;
  is_public: boolean;
  vote_count: number;
  created_at: string;
  author_username?: string;
  author_avatar?: string;
}

export interface RecipeOfWeekEntry extends Recipe {
  week_votes: number;
}

export interface MealSlot {
  id: string;
  circle_id: string;
  date: string;
  meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  confirmed_recipe_id: string | null;
  status: 'open' | 'voting' | 'confirmed';
  voting_deadline: string | null;
  is_leftover: boolean;
  is_recurring: boolean;
  recurrence_rule: string | null;
  created_at: string;
}

export interface Proposal {
  id: string;
  slot_id: string;
  recipe_id: string;
  proposed_by: string;
  created_at: string;
  recipe_title?: string;
  recipe_image_url?: string | null;
  recipe_dietary_tags?: string[];
}

export interface Vote {
  id: string;
  proposal_id: string;
  user_id: string;
  vote_type: 'upvote' | 'veto' | 'rank';
  rank_position: number | null;
}

export interface TallyResult {
  proposal_id: string;
  upvotes: number;
  vetoes: number;
  rank_score: number;
  total_score: number;
}

export interface GroceryItem {
  id: string;
  circle_id: string;
  week_start: string;
  name: string;
  quantity: number | null;
  unit: string | null;
  category: 'produce' | 'dairy' | 'protein' | 'pantry' | 'frozen' | 'other';
  is_checked: boolean;
  checked_by: string | null;
  source_recipe_ids: string[];
}

export interface PantryItem {
  id: string;
  circle_id: string;
  name: string;
  quantity: number | null;
  unit: string | null;
  expiry_date: string | null;
  category: string;
  added_by: string;
  created_at: string;
}

export interface Achievement {
  id: string;
  user_id: string;
  badge_type: string;
  badge_data: Record<string, unknown>;
  earned_at: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface Post {
  id: string;
  user_id: string;
  content: string;
  image_url: string | null;
  like_count: number;
  comment_count: number;
  created_at: string;
  author_username?: string;
  author_avatar?: string | null;
  is_liked: boolean;
}

export interface PostComment {
  id: string;
  post_id: string;
  user_id: string;
  content: string;
  created_at: string;
  author_username?: string;
  author_avatar?: string | null;
}

export interface Message {
  id: string;
  sender_id: string;
  recipient_id: string;
  content: string;
  expires_at: string;
  read_at: string | null;
  created_at: string;
  sender_username?: string;
  sender_avatar?: string | null;
}

export interface Conversation {
  user_id: string;
  username: string;
  avatar_url: string | null;
  last_message: string;
  last_message_at: string;
  unread_count: number;
}
