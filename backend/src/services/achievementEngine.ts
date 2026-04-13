import { query } from '../config/database';

export type BadgeType =
  | 'first_recipe'
  | 'streak_7'
  | 'streak_30'
  | 'cuisine_explorer'
  | 'budget_master'
  | 'social_chef'
  | 'meal_planner';

export interface Achievement {
  id: string;
  user_id: string;
  badge_type: BadgeType;
  badge_data: Record<string, unknown>;
  earned_at: string;
}

export async function awardBadge(
  userId: string,
  badgeType: BadgeType,
  badgeData: Record<string, unknown> = {}
): Promise<Achievement | null> {
  const { rows } = await query<Achievement>(
    `INSERT INTO achievements (user_id, badge_type, badge_data)
     VALUES ($1, $2, $3)
     ON CONFLICT (user_id, badge_type) DO NOTHING
     RETURNING *`,
    [userId, badgeType, JSON.stringify(badgeData)]
  );
  return rows[0] || null;
}

export async function checkAndAwardOnRecipeCreate(userId: string): Promise<Achievement[]> {
  const awarded: Achievement[] = [];

  // First recipe badge
  const { rows: recipeCount } = await query<{ count: string }>(
    'SELECT COUNT(*) as count FROM recipes WHERE author_id = $1',
    [userId]
  );
  if (parseInt(recipeCount[0].count) === 1) {
    const badge = await awardBadge(userId, 'first_recipe');
    if (badge) awarded.push(badge);
  }

  // Social chef (5+ public recipes)
  const { rows: publicCount } = await query<{ count: string }>(
    'SELECT COUNT(*) as count FROM recipes WHERE author_id = $1 AND is_public = true',
    [userId]
  );
  if (parseInt(publicCount[0].count) >= 5) {
    const badge = await awardBadge(userId, 'social_chef');
    if (badge) awarded.push(badge);
  }

  // Cuisine explorer (5+ different cuisine types)
  const { rows: cuisines } = await query<{ count: string }>(
    'SELECT COUNT(DISTINCT cuisine_type) as count FROM recipes WHERE author_id = $1 AND cuisine_type IS NOT NULL',
    [userId]
  );
  if (parseInt(cuisines[0].count) >= 5) {
    const badge = await awardBadge(userId, 'cuisine_explorer');
    if (badge) awarded.push(badge);
  }

  return awarded;
}

export async function checkAndAwardOnMealConfirmed(userId: string): Promise<Achievement[]> {
  const awarded: Achievement[] = [];

  // Update cooking streak
  const { rows: userData } = await query<{ cooking_streak: number; last_cooked_at: string | null }>(
    'SELECT cooking_streak, last_cooked_at FROM users WHERE id = $1',
    [userId]
  );
  if (!userData[0]) return awarded;

  const lastCooked = userData[0].last_cooked_at ? new Date(userData[0].last_cooked_at) : null;
  const now = new Date();
  const daysDiff = lastCooked
    ? Math.floor((now.getTime() - lastCooked.getTime()) / (1000 * 60 * 60 * 24))
    : null;

  let newStreak = userData[0].cooking_streak;
  if (daysDiff === null || daysDiff >= 2) {
    newStreak = 1;
  } else if (daysDiff === 1) {
    newStreak++;
  }

  await query(
    'UPDATE users SET cooking_streak = $1, last_cooked_at = NOW() WHERE id = $2',
    [newStreak, userId]
  );

  if (newStreak >= 7) {
    const badge = await awardBadge(userId, 'streak_7', { streak: newStreak });
    if (badge) awarded.push(badge);
  }
  if (newStreak >= 30) {
    const badge = await awardBadge(userId, 'streak_30', { streak: newStreak });
    if (badge) awarded.push(badge);
  }

  return awarded;
}

export async function getUserAchievements(userId: string): Promise<Achievement[]> {
  const { rows } = await query<Achievement>(
    'SELECT * FROM achievements WHERE user_id = $1 ORDER BY earned_at DESC',
    [userId]
  );
  return rows;
}
