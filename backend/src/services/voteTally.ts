import { VoteWithProposal } from '../models/votes';

export interface TallyResult {
  proposal_id: string;
  upvotes: number;
  vetoes: number;
  rank_score: number;
  total_score: number;
  winner?: boolean;
}

export interface TallyMap {
  [proposalId: string]: TallyResult;
}

export function tallyVotes(proposalIds: string[], votes: VoteWithProposal[]): TallyMap {
  const tally: TallyMap = {};

  for (const id of proposalIds) {
    tally[id] = { proposal_id: id, upvotes: 0, vetoes: 0, rank_score: 0, total_score: 0 };
  }

  for (const vote of votes) {
    if (!tally[vote.proposal_id]) continue;
    if (vote.vote_type === 'upvote') {
      tally[vote.proposal_id].upvotes++;
    } else if (vote.vote_type === 'veto') {
      tally[vote.proposal_id].vetoes++;
    } else if (vote.vote_type === 'rank' && vote.rank_position !== null) {
      // Higher rank = more points (inverse position)
      tally[vote.proposal_id].rank_score += Math.max(0, 10 - vote.rank_position);
    }
  }

  const totalVoters = new Set(votes.map((v) => v.user_id)).size;

  for (const id of proposalIds) {
    const t = tally[id];
    // Vetoed proposals get disqualified if veto count exceeds threshold
    const vetoThreshold = Math.ceil(totalVoters * 0.5);
    t.total_score = t.vetoes >= vetoThreshold ? -Infinity : t.upvotes * 2 + t.rank_score;
  }

  return tally;
}

/**
 * Instant Runoff Voting — determines winner from ranked votes.
 * Returns the winning proposal_id or null.
 */
export function instantRunoff(
  proposalIds: string[],
  rankedVotesByUser: Map<string, string[]> // userId -> ordered proposalIds
): string | null {
  if (proposalIds.length === 0) return null;
  if (proposalIds.length === 1) return proposalIds[0];

  let remaining = [...proposalIds];

  while (remaining.length > 1) {
    const firstChoiceCounts: Record<string, number> = {};
    for (const id of remaining) firstChoiceCounts[id] = 0;

    let totalBallots = 0;
    for (const [, ranked] of rankedVotesByUser) {
      const top = ranked.find((r) => remaining.includes(r));
      if (top) {
        firstChoiceCounts[top]++;
        totalBallots++;
      }
    }

    const majority = totalBallots / 2;
    for (const id of remaining) {
      if (firstChoiceCounts[id] > majority) return id;
    }

    // Eliminate candidate with fewest first-choice votes
    const minVotes = Math.min(...remaining.map((id) => firstChoiceCounts[id]));
    remaining = remaining.filter((id) => firstChoiceCounts[id] > minVotes);
  }

  return remaining[0] || null;
}

/**
 * "Surprise Me" — weighted random selection by vote score.
 */
export function surpriseMe(tally: TallyMap): string | null {
  const entries = Object.values(tally).filter((t) => t.total_score > -Infinity);
  if (!entries.length) return null;
  const total = entries.reduce((s, t) => s + Math.max(0, t.total_score) + 1, 0);
  let rand = Math.random() * total;
  for (const entry of entries) {
    rand -= Math.max(0, entry.total_score) + 1;
    if (rand <= 0) return entry.proposal_id;
  }
  return entries[entries.length - 1].proposal_id;
}

/**
 * Determine winner from votes using combined scoring.
 */
export function determineWinner(
  proposalIds: string[],
  votes: VoteWithProposal[]
): string | null {
  const tally = tallyVotes(proposalIds, votes);
  const sorted = Object.values(tally)
    .filter((t) => t.total_score > -Infinity)
    .sort((a, b) => b.total_score - a.total_score);
  return sorted[0]?.proposal_id || null;
}
