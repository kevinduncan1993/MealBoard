import { query } from '../config/database';

export interface Vote {
  id: string;
  proposal_id: string;
  user_id: string;
  vote_type: 'upvote' | 'veto' | 'rank';
  rank_position: number | null;
  created_at: string;
  updated_at: string;
}

export interface VoteWithProposal extends Vote {
  recipe_id: string;
  recipe_title: string;
}

export async function castVote(
  proposalId: string,
  userId: string,
  voteType: Vote['vote_type'],
  rankPosition?: number
): Promise<Vote> {
  const { rows } = await query<Vote>(
    `INSERT INTO votes (proposal_id, user_id, vote_type, rank_position)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (proposal_id, user_id)
     DO UPDATE SET vote_type = EXCLUDED.vote_type, rank_position = EXCLUDED.rank_position, updated_at = NOW()
     RETURNING *`,
    [proposalId, userId, voteType, rankPosition ?? null]
  );
  return rows[0];
}

export async function getVotesForSlot(slotId: string): Promise<VoteWithProposal[]> {
  const { rows } = await query<VoteWithProposal>(
    `SELECT v.*, p.recipe_id, r.title as recipe_title
     FROM votes v
     JOIN proposals p ON p.id = v.proposal_id
     JOIN recipes r ON r.id = p.recipe_id
     WHERE p.slot_id = $1`,
    [slotId]
  );
  return rows;
}

export async function getUserVotesForSlot(
  slotId: string,
  userId: string
): Promise<Vote[]> {
  const { rows } = await query<Vote>(
    `SELECT v.* FROM votes v
     JOIN proposals p ON p.id = v.proposal_id
     WHERE p.slot_id = $1 AND v.user_id = $2`,
    [slotId, userId]
  );
  return rows;
}

export async function hasUsedVeto(
  userId: string,
  circleId: string,
  weekStart: string
): Promise<boolean> {
  const { rows } = await query(
    'SELECT 1 FROM veto_usage WHERE user_id = $1 AND circle_id = $2 AND week_start = $3',
    [userId, circleId, weekStart]
  );
  return rows.length > 0;
}

export async function recordVetoUsage(
  userId: string,
  circleId: string,
  weekStart: string
): Promise<void> {
  await query(
    `INSERT INTO veto_usage (user_id, circle_id, week_start)
     VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
    [userId, circleId, weekStart]
  );
}
