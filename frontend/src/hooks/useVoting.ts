'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { votesApi, mealsApi } from '@/lib/api';
import { useVoteStore } from '@/store/voteStore';
import { useEffect } from 'react';

export function useVoting(slotId?: string) {
  const queryClient = useQueryClient();
  const { tallies, updateTally, setProposals } = useVoteStore();

  const { data: voteData, isLoading } = useQuery({
    queryKey: ['votes', slotId],
    queryFn: () => votesApi.results(slotId!),
    enabled: !!slotId,
    refetchInterval: false,
  });

  const { data: proposals } = useQuery({
    queryKey: ['proposals', slotId],
    queryFn: () => mealsApi.proposals(slotId!),
    enabled: !!slotId,
  });

  useEffect(() => {
    if (voteData?.tally && slotId) {
      updateTally(slotId, voteData.tally);
    }
  }, [voteData, slotId, updateTally]);

  useEffect(() => {
    if (proposals && slotId) {
      setProposals(slotId, proposals);
    }
  }, [proposals, slotId, setProposals]);

  const castVote = useMutation({
    mutationFn: (data: { proposal_id: string; vote_type: 'upvote' | 'veto' | 'rank'; rank_position?: number }) =>
      votesApi.cast({ ...data, slot_id: slotId! }),
    onSuccess: (result) => {
      if (slotId) {
        updateTally(slotId, result.tally);
      }
      queryClient.invalidateQueries({ queryKey: ['votes', slotId] });
    },
  });

  return {
    tally: slotId ? tallies[slotId] : {},
    proposals: proposals || [],
    userVotes: voteData?.user_votes || [],
    isLoading,
    castVote,
  };
}
