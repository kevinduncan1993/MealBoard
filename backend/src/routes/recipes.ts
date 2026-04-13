import { Router } from 'express';
import { z } from 'zod';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
  createRecipe, getRecipeById, getPublicRecipes, getUserRecipes,
  updateRecipe, deleteRecipe, getSuggestedRecipes,
  getRandomRecipe, getRecipeOfWeekLeaderboard, getUserRecipeOfWeekVote,
  upsertRecipeOfWeekVote, getCurrentWeekStart,
} from '../models/recipes';
import { isMember, getCircleMembers } from '../models/circles';

const router = Router();

const recipeSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  image_url: z.string().url().optional(),
  ingredients: z.array(z.object({
    name: z.string(),
    quantity: z.number(),
    unit: z.string(),
  })),
  steps: z.array(z.string()),
  nutrition: z.record(z.number()).default({}),
  dietary_tags: z.array(z.string()).default([]),
  cuisine_type: z.string().optional(),
  prep_time_minutes: z.number().int().positive().optional(),
  cook_time_minutes: z.number().int().positive().optional(),
  servings: z.number().int().positive().default(4),
  estimated_cost: z.number().positive().optional(),
  is_public: z.boolean().default(false),
});

// List public recipes
router.get('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { search, tags, limit, offset } = req.query;
    const tagList = tags ? String(tags).split(',') : undefined;
    const recipes = await getPublicRecipes(
      search ? String(search) : undefined,
      tagList,
      Number(limit) || 20,
      Number(offset) || 0
    );
    return res.json(recipes);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// My recipes
router.get('/mine', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const recipes = await getUserRecipes(req.user!.id);
    return res.json(recipes);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Suggestions filtered by circle dietary restrictions
router.get('/suggestions', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { circle_id } = req.query;
    let excludeTags: string[] = [];
    if (circle_id) {
      const member = await isMember(String(circle_id), req.user!.id);
      if (!member) return res.status(403).json({ error: 'Not a member' });
      const members = await getCircleMembers(String(circle_id));
      const allAllergies = members.flatMap((m) => (m.dietary_profile as any)?.allergies || []);
      excludeTags = [...new Set(allAllergies)];
    }
    const recipes = await getSuggestedRecipes(excludeTags, 20);
    return res.json(recipes);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Random recipe
router.get('/random', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { tags } = req.query;
    const excludeTags = tags ? String(tags).split(',').filter(Boolean) : [];
    const recipe = await getRandomRecipe(excludeTags);
    if (!recipe) return res.status(404).json({ error: 'No recipes found' });
    return res.json(recipe);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Recipe of the week leaderboard
router.get('/recipe-of-week', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const weekStart = getCurrentWeekStart();
    const leaderboard = await getRecipeOfWeekLeaderboard(weekStart);
    const userVote = await getUserRecipeOfWeekVote(req.user!.id, weekStart);
    return res.json({ leaderboard, userVote, weekStart });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Vote for recipe of the week
router.post('/recipe-of-week/vote', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { recipe_id } = req.body;
    if (!recipe_id) return res.status(400).json({ error: 'recipe_id required' });
    const weekStart = getCurrentWeekStart();
    await upsertRecipeOfWeekVote(req.user!.id, recipe_id, weekStart);
    const leaderboard = await getRecipeOfWeekLeaderboard(weekStart);
    return res.json({ leaderboard, userVote: recipe_id, weekStart });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Create recipe
router.post('/', authMiddleware, validate(recipeSchema), async (req: AuthRequest, res) => {
  try {
    const recipe = await createRecipe({ ...req.body, author_id: req.user!.id });
    return res.status(201).json(recipe);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Get recipe by ID
router.get('/:id', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const recipe = await getRecipeById(req.params.id);
    if (!recipe) return res.status(404).json({ error: 'Recipe not found' });
    if (!recipe.is_public && recipe.author_id !== req.user!.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    return res.json(recipe);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Update recipe
router.patch('/:id', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const recipe = await updateRecipe(req.params.id, req.user!.id, req.body);
    if (!recipe) return res.status(404).json({ error: 'Recipe not found or not authorized' });
    return res.json(recipe);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete recipe
router.delete('/:id', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const ok = await deleteRecipe(req.params.id, req.user!.id);
    if (!ok) return res.status(404).json({ error: 'Recipe not found or not authorized' });
    return res.json({ ok: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Get favorites
router.get('/favorites/list', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { rows } = await (await import('../config/database')).query(
      `SELECT r.* FROM recipes r
       JOIN favorite_recipes f ON f.recipe_id = r.id
       WHERE f.user_id = $1
       ORDER BY f.created_at DESC`,
      [req.user!.id]
    );
    return res.json(rows);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Toggle favorite
router.post('/:id/favorite', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const db = await import('../config/database');
    const { rows: existing } = await db.query(
      'SELECT 1 FROM favorite_recipes WHERE user_id = $1 AND recipe_id = $2',
      [req.user!.id, req.params.id]
    );
    if (existing.length > 0) {
      await db.query('DELETE FROM favorite_recipes WHERE user_id = $1 AND recipe_id = $2', [req.user!.id, req.params.id]);
      return res.json({ favorited: false });
    } else {
      await db.query('INSERT INTO favorite_recipes (user_id, recipe_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [req.user!.id, req.params.id]);
      return res.json({ favorited: true });
    }
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Check if favorited
router.get('/:id/favorite', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const db = await import('../config/database');
    const { rows } = await db.query(
      'SELECT 1 FROM favorite_recipes WHERE user_id = $1 AND recipe_id = $2',
      [req.user!.id, req.params.id]
    );
    return res.json({ favorited: rows.length > 0 });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
