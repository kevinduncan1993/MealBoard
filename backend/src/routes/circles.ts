import { Router } from 'express';
import { z } from 'zod';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
  createCircle, getCircleById, getUserCircles, getCircleMembers,
  getCircleByInviteCode, addMember, isMember, updateCircle, deleteCircle, regenerateInviteCode,
} from '../models/circles';

const router = Router();

const createSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  weekly_budget: z.number().positive().optional(),
});

const updateSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
  weekly_budget: z.number().positive().optional(),
});

// List user's circles
router.get('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const circles = await getUserCircles(req.user!.id);
    return res.json(circles);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Create circle
router.post('/', authMiddleware, validate(createSchema), async (req: AuthRequest, res) => {
  try {
    const circle = await createCircle(req.body.name, req.body.description || null, req.user!.id, req.body.weekly_budget);
    return res.status(201).json(circle);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Join via invite code
router.post('/join', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { invite_code } = req.body;
    if (!invite_code) return res.status(400).json({ error: 'invite_code required' });
    const circle = await getCircleByInviteCode(invite_code.toUpperCase());
    if (!circle) return res.status(404).json({ error: 'Invalid invite code' });
    await addMember(circle.id, req.user!.id);
    return res.json(circle);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Get circle details
router.get('/:id', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const circle = await getCircleById(req.params.id);
    if (!circle) return res.status(404).json({ error: 'Circle not found' });
    const member = await isMember(circle.id, req.user!.id);
    if (!member) return res.status(403).json({ error: 'Not a member' });
    const members = await getCircleMembers(circle.id);
    return res.json({ ...circle, members });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Get circle members
router.get('/:id/members', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const member = await isMember(req.params.id, req.user!.id);
    if (!member) return res.status(403).json({ error: 'Not a member' });
    const members = await getCircleMembers(req.params.id);
    return res.json(members);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Update circle
router.patch('/:id', authMiddleware, validate(updateSchema), async (req: AuthRequest, res) => {
  try {
    const circle = await getCircleById(req.params.id);
    if (!circle) return res.status(404).json({ error: 'Circle not found' });
    if (circle.owner_id !== req.user!.id) return res.status(403).json({ error: 'Not the owner' });
    const updated = await updateCircle(req.params.id, req.body);
    return res.json(updated);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete circle
router.delete('/:id', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const circle = await getCircleById(req.params.id);
    if (!circle) return res.status(404).json({ error: 'Circle not found' });
    if (circle.owner_id !== req.user!.id) return res.status(403).json({ error: 'Not the owner' });
    await deleteCircle(req.params.id);
    return res.json({ ok: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Regenerate invite code
router.post('/:id/regenerate-invite', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const circle = await getCircleById(req.params.id);
    if (!circle) return res.status(404).json({ error: 'Circle not found' });
    if (circle.owner_id !== req.user!.id) return res.status(403).json({ error: 'Not the owner' });
    const newCode = await regenerateInviteCode(req.params.id);
    return res.json({ invite_code: newCode });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
