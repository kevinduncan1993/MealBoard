import { Router } from 'express';
import { z } from 'zod';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { isMember } from '../models/circles';
import { getGroceryList, checkGroceryItem, getPantryItems, createPantryItem, updatePantryItem, deletePantryItem } from '../models/grocery';
import { aggregateGroceries } from '../services/groceryAggregator';
import { getIO } from '../config/socket';

const router = Router();

const checkSchema = z.object({ is_checked: z.boolean() });

const pantryCreateSchema = z.object({
  name: z.string().min(1),
  quantity: z.number().positive().optional(),
  unit: z.string().optional(),
  expiry_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  category: z.string().default('other'),
});

// Get aggregated grocery list
router.get('/circles/:circleId/grocery', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { circleId } = req.params;
    const member = await isMember(circleId, req.user!.id);
    if (!member) return res.status(403).json({ error: 'Not a member' });

    const { week_start, regenerate } = req.query;
    const weekStart = week_start ? String(week_start) : getCurrentWeekStart();

    if (regenerate === 'true') {
      await aggregateGroceries(circleId, weekStart);
    }

    const items = await getGroceryList(circleId, weekStart);
    return res.json(items);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Check/uncheck grocery item
router.patch('/circles/:circleId/grocery/:itemId', authMiddleware, validate(checkSchema), async (req: AuthRequest, res) => {
  try {
    const { circleId, itemId } = req.params;
    const member = await isMember(circleId, req.user!.id);
    if (!member) return res.status(403).json({ error: 'Not a member' });
    const item = await checkGroceryItem(itemId, circleId, req.user!.id, req.body.is_checked);
    if (!item) return res.status(404).json({ error: 'Item not found' });
    try {
      getIO().to(`circle:${circleId}`).emit('grocery_update', { item });
    } catch {}
    return res.json(item);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Pantry CRUD
router.get('/circles/:circleId/pantry', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { circleId } = req.params;
    const member = await isMember(circleId, req.user!.id);
    if (!member) return res.status(403).json({ error: 'Not a member' });
    const items = await getPantryItems(circleId);
    return res.json(items);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/circles/:circleId/pantry', authMiddleware, validate(pantryCreateSchema), async (req: AuthRequest, res) => {
  try {
    const { circleId } = req.params;
    const member = await isMember(circleId, req.user!.id);
    if (!member) return res.status(403).json({ error: 'Not a member' });
    const item = await createPantryItem(circleId, req.user!.id, req.body);
    return res.status(201).json(item);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.patch('/circles/:circleId/pantry/:itemId', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { circleId, itemId } = req.params;
    const member = await isMember(circleId, req.user!.id);
    if (!member) return res.status(403).json({ error: 'Not a member' });
    const item = await updatePantryItem(itemId, circleId, req.body);
    if (!item) return res.status(404).json({ error: 'Item not found' });
    return res.json(item);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/circles/:circleId/pantry/:itemId', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { circleId, itemId } = req.params;
    const member = await isMember(circleId, req.user!.id);
    if (!member) return res.status(403).json({ error: 'Not a member' });
    const ok = await deletePantryItem(itemId, circleId);
    if (!ok) return res.status(404).json({ error: 'Item not found' });
    return res.json({ ok: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

function getCurrentWeekStart(): string {
  const d = new Date();
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  return d.toISOString().slice(0, 10);
}

export default router;
