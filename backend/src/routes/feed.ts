import { Router } from 'express';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { getPublicRecipes } from '../models/recipes';
import { query } from '../config/database';

const router = Router();

// Trending recipes this week
router.get('/trending', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { rows } = await query(
      `SELECT r.*, u.username as author_username, u.avatar_url as author_avatar
       FROM recipes r
       JOIN users u ON u.id = r.author_id
       WHERE r.is_public = true
       ORDER BY r.vote_count DESC, r.created_at DESC
       LIMIT 20`
    );
    return res.json(rows);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Recent public recipes (feed)
router.get('/recent', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { rows } = await query(
      `SELECT r.*, u.username as author_username, u.avatar_url as author_avatar
       FROM recipes r
       JOIN users u ON u.id = r.author_id
       WHERE r.is_public = true
       ORDER BY r.created_at DESC
       LIMIT 30`
    );
    return res.json(rows);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
