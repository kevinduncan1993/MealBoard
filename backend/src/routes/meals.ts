import { Router } from 'express';
import { z } from 'zod';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { isMember } from '../models/circles';
import {
  createMealSlot, getMealSlotById, getMealSlotsByCircleAndWeek,
  updateMealSlotStatus, createProposal, getProposalsForSlot, deleteMealSlot,
} from '../models/meals';
import { getIO } from '../config/socket';

const router = Router();

const createSlotSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  meal_type: z.enum(['breakfast', 'lunch', 'dinner', 'snack']),
  voting_deadline: z.string().datetime().optional(),
});

const proposeSchema = z.object({
  recipe_id: z.string().uuid(),
});

// Get meal slots for a circle/week
router.get('/circles/:circleId/slots', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { circleId } = req.params;
    const { week_start } = req.query;
    const member = await isMember(circleId, req.user!.id);
    if (!member) return res.status(403).json({ error: 'Not a member' });
    const start = week_start ? String(week_start) : getWeekStart();
    const end = addDays(start, 6);
    const slots = await getMealSlotsByCircleAndWeek(circleId, start, end);
    return res.json(slots);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Create meal slot
router.post('/circles/:circleId/slots', authMiddleware, validate(createSlotSchema), async (req: AuthRequest, res) => {
  try {
    const { circleId } = req.params;
    const member = await isMember(circleId, req.user!.id);
    if (!member) return res.status(403).json({ error: 'Not a member' });
    const slot = await createMealSlot(circleId, req.body.date, req.body.meal_type, req.body.voting_deadline);
    return res.status(201).json(slot);
  } catch (err: any) {
    if (err.code === '23505') return res.status(409).json({ error: 'Meal slot already exists for this date/type' });
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete meal slot
router.delete('/circles/:circleId/slots/:slotId', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { circleId, slotId } = req.params;
    const member = await isMember(circleId, req.user!.id);
    if (!member) return res.status(403).json({ error: 'Not a member' });
    const ok = await deleteMealSlot(slotId, circleId);
    if (!ok) return res.status(404).json({ error: 'Slot not found' });
    return res.json({ ok: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Get proposals for a slot
router.get('/slots/:slotId/proposals', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const slot = await getMealSlotById(req.params.slotId);
    if (!slot) return res.status(404).json({ error: 'Slot not found' });
    const member = await isMember(slot.circle_id, req.user!.id);
    if (!member) return res.status(403).json({ error: 'Not a member' });
    const proposals = await getProposalsForSlot(req.params.slotId);
    return res.json(proposals);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Propose recipe for a slot
router.post('/slots/:slotId/propose', authMiddleware, validate(proposeSchema), async (req: AuthRequest, res) => {
  try {
    const slot = await getMealSlotById(req.params.slotId);
    if (!slot) return res.status(404).json({ error: 'Slot not found' });
    const member = await isMember(slot.circle_id, req.user!.id);
    if (!member) return res.status(403).json({ error: 'Not a member' });
    if (slot.status === 'confirmed') return res.status(400).json({ error: 'Slot already confirmed' });
    const proposal = await createProposal(req.params.slotId, req.body.recipe_id, req.user!.id);
    try {
      getIO().to(`circle:${slot.circle_id}`).emit('proposal_new', { slot_id: slot.id, proposal });
    } catch {}
    return res.status(201).json(proposal);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Confirm meal slot
router.post('/slots/:slotId/confirm', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const slot = await getMealSlotById(req.params.slotId);
    if (!slot) return res.status(404).json({ error: 'Slot not found' });
    const member = await isMember(slot.circle_id, req.user!.id);
    if (!member) return res.status(403).json({ error: 'Not a member' });
    const { recipe_id } = req.body;
    const updated = await updateMealSlotStatus(req.params.slotId, 'confirmed', recipe_id);
    try {
      getIO().to(`circle:${slot.circle_id}`).emit('meal_confirmed', { slot: updated });
    } catch {}
    return res.json(updated);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

function getWeekStart(): string {
  const d = new Date();
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  return d.toISOString().slice(0, 10);
}

function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export default router;
