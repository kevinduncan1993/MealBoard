import { Router } from 'express';
import { z } from 'zod';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { isMember } from '../models/circles';
import { getMealSlotById, getProposalsForSlot } from '../models/meals';
import { castVote, getVotesForSlot, getUserVotesForSlot, hasUsedVeto, recordVetoUsage } from '../models/votes';
import { tallyVotes } from '../services/voteTally';
import { getIO } from '../config/socket';

const router = Router();

const voteSchema = z.object({
  proposal_id: z.string().uuid(),
  slot_id: z.string().uuid(),
  vote_type: z.enum(['upvote', 'veto', 'rank']),
  rank_position: z.number().int().min(1).optional(),
});

function getWeekStart(date: Date): string {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  return d.toISOString().slice(0, 10);
}

// Cast vote
router.post('/', authMiddleware, validate(voteSchema), async (req: AuthRequest, res) => {
  try {
    const { proposal_id, slot_id, vote_type, rank_position } = req.body;
    const slot = await getMealSlotById(slot_id);
    if (!slot) return res.status(404).json({ error: 'Slot not found' });
    const member = await isMember(slot.circle_id, req.user!.id);
    if (!member) return res.status(403).json({ error: 'Not a member' });
    if (slot.status === 'confirmed') return res.status(400).json({ error: 'Slot already confirmed' });

    // Handle veto
    if (vote_type === 'veto') {
      const weekStart = getWeekStart(new Date(slot.date));
      const used = await hasUsedVeto(req.user!.id, slot.circle_id, weekStart);
      if (used) return res.status(400).json({ error: 'Veto already used this week' });
      await recordVetoUsage(req.user!.id, slot.circle_id, weekStart);
    }

    const vote = await castVote(proposal_id, req.user!.id, vote_type, rank_position);

    // Get updated tally and broadcast
    const allVotes = await getVotesForSlot(slot_id);
    const proposals = await getProposalsForSlot(slot_id);
    const tally = tallyVotes(proposals.map((p) => p.id), allVotes);

    try {
      getIO().to(`circle:${slot.circle_id}`).emit('vote_update', {
        slot_id,
        tally,
        vote: { ...vote, user_id: req.user!.id },
      });
    } catch {}

    return res.status(201).json({ vote, tally });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Get vote results for a slot
router.get('/slots/:slotId', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const slot = await getMealSlotById(req.params.slotId);
    if (!slot) return res.status(404).json({ error: 'Slot not found' });
    const member = await isMember(slot.circle_id, req.user!.id);
    if (!member) return res.status(403).json({ error: 'Not a member' });

    const allVotes = await getVotesForSlot(req.params.slotId);
    const proposals = await getProposalsForSlot(req.params.slotId);
    const userVotes = await getUserVotesForSlot(req.params.slotId, req.user!.id);
    const tally = tallyVotes(proposals.map((p) => p.id), allVotes);

    return res.json({ votes: allVotes, tally, user_votes: userVotes, proposals });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
