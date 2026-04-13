import { query } from '../config/database';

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
  updated_at: string;
}

export async function createRecipe(data: Omit<Recipe, 'id' | 'vote_count' | 'created_at' | 'updated_at'>): Promise<Recipe> {
  const { rows } = await query<Recipe>(
    `INSERT INTO recipes
     (author_id, title, description, image_url, ingredients, steps, nutrition,
      dietary_tags, cuisine_type, prep_time_minutes, cook_time_minutes, servings, estimated_cost, is_public)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
     RETURNING *`,
    [
      data.author_id, data.title, data.description, data.image_url,
      JSON.stringify(data.ingredients), JSON.stringify(data.steps), JSON.stringify(data.nutrition),
      data.dietary_tags, data.cuisine_type, data.prep_time_minutes, data.cook_time_minutes,
      data.servings, data.estimated_cost, data.is_public,
    ]
  );
  return rows[0];
}

export async function getRecipeById(id: string): Promise<Recipe | null> {
  const { rows } = await query<Recipe>('SELECT * FROM recipes WHERE id = $1', [id]);
  return rows[0] || null;
}

export async function getPublicRecipes(
  search?: string,
  tags?: string[],
  limit = 20,
  offset = 0
): Promise<Recipe[]> {
  let sql = 'SELECT * FROM recipes WHERE is_public = true';
  const vals: unknown[] = [];
  let idx = 1;
  if (search) {
    sql += ` AND (title ILIKE $${idx} OR description ILIKE $${idx})`;
    vals.push(`%${search}%`);
    idx++;
  }
  if (tags && tags.length > 0) {
    sql += ` AND dietary_tags @> $${idx}`;
    vals.push(tags);
    idx++;
  }
  sql += ` ORDER BY vote_count DESC, created_at DESC LIMIT $${idx} OFFSET $${idx + 1}`;
  vals.push(limit, offset);
  const { rows } = await query<Recipe>(sql, vals);
  return rows;
}

export async function getUserRecipes(authorId: string): Promise<Recipe[]> {
  const { rows } = await query<Recipe>(
    'SELECT * FROM recipes WHERE author_id = $1 ORDER BY created_at DESC',
    [authorId]
  );
  return rows;
}

export async function getSuggestedRecipes(excludeTags: string[], limit = 20): Promise<Recipe[]> {
  // Return public recipes that don't conflict with given dietary restrictions
  const { rows } = await query<Recipe>(
    `SELECT * FROM recipes WHERE is_public = true
     AND NOT (dietary_tags && $1::text[])
     ORDER BY vote_count DESC LIMIT $2`,
    [excludeTags, limit]
  );
  return rows;
}

export async function updateRecipe(id: string, authorId: string, data: Partial<Recipe>): Promise<Recipe | null> {
  const fields = ['title','description','image_url','ingredients','steps','nutrition',
                  'dietary_tags','cuisine_type','prep_time_minutes','cook_time_minutes',
                  'servings','estimated_cost','is_public'];
  const sets: string[] = [];
  const vals: unknown[] = [];
  let idx = 1;
  for (const f of fields) {
    if (data[f as keyof Recipe] !== undefined) {
      const val = data[f as keyof Recipe];
      sets.push(`${f} = $${idx++}`);
      vals.push(typeof val === 'object' && val !== null ? JSON.stringify(val) : val);
    }
  }
  if (!sets.length) return null;
  vals.push(id, authorId);
  const { rows } = await query<Recipe>(
    `UPDATE recipes SET ${sets.join(', ')} WHERE id = $${idx} AND author_id = $${idx + 1} RETURNING *`,
    vals
  );
  return rows[0] || null;
}

export async function deleteRecipe(id: string, authorId: string): Promise<boolean> {
  const { rowCount } = await query(
    'DELETE FROM recipes WHERE id = $1 AND author_id = $2',
    [id, authorId]
  );
  return (rowCount ?? 0) > 0;
}

export async function incrementVoteCount(id: string): Promise<void> {
  await query('UPDATE recipes SET vote_count = vote_count + 1 WHERE id = $1', [id]);
}

export async function getRandomRecipe(excludeTags: string[] = []): Promise<Recipe | null> {
  let sql = 'SELECT * FROM recipes WHERE is_public = true';
  const vals: unknown[] = [];
  if (excludeTags.length > 0) {
    sql += ' AND NOT (dietary_tags && $1::text[])';
    vals.push(excludeTags);
  }
  sql += ' ORDER BY RANDOM() LIMIT 1';
  const { rows } = await query<Recipe>(sql, vals);
  return rows[0] || null;
}

export async function getRecipeOfWeekLeaderboard(weekStart: string): Promise<Array<Recipe & { week_votes: number }>> {
  const { rows } = await query<Recipe & { week_votes: number }>(
    `SELECT r.*, COALESCE(v.week_votes, 0)::int as week_votes
     FROM recipes r
     LEFT JOIN (
       SELECT recipe_id, COUNT(*) as week_votes
       FROM recipe_of_week_votes
       WHERE week_start = $1
       GROUP BY recipe_id
     ) v ON r.id = v.recipe_id
     WHERE r.is_public = true
     ORDER BY week_votes DESC, r.vote_count DESC
     LIMIT 20`,
    [weekStart]
  );
  return rows;
}

export async function getUserRecipeOfWeekVote(userId: string, weekStart: string): Promise<string | null> {
  const { rows } = await query<{ recipe_id: string }>(
    'SELECT recipe_id FROM recipe_of_week_votes WHERE user_id = $1 AND week_start = $2',
    [userId, weekStart]
  );
  return rows[0]?.recipe_id || null;
}

export async function upsertRecipeOfWeekVote(userId: string, recipeId: string, weekStart: string): Promise<void> {
  await query(
    `INSERT INTO recipe_of_week_votes (user_id, recipe_id, week_start)
     VALUES ($1, $2, $3)
     ON CONFLICT (user_id, week_start) DO UPDATE SET recipe_id = $2`,
    [userId, recipeId, weekStart]
  );
}

export function getCurrentWeekStart(): string {
  const d = new Date();
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  return d.toISOString().slice(0, 10);
}
