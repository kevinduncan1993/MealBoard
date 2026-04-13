import { create } from 'zustand';
import { TallyResult, Proposal } from '@/types';

interface VoteState {
  tallies: Record<string, Record<string, TallyResult>>; // slotId -> proposalId -> tally
  proposals: Record<string, Proposal[]>; // slotId -> proposals
  updateTally: (slotId: string, tally: Record<string, TallyResult>) => void;
  setProposals: (slotId: string, proposals: Proposal[]) => void;
  clearSlot: (slotId: string) => void;
}

export const useVoteStore = create<VoteState>((set) => ({
  tallies: {},
  proposals: {},
  updateTally: (slotId, tally) =>
    set((state) => ({ tallies: { ...state.tallies, [slotId]: tally } })),
  setProposals: (slotId, proposals) =>
    set((state) => ({ proposals: { ...state.proposals, [slotId]: proposals } })),
  clearSlot: (slotId) =>
    set((state) => {
      const { [slotId]: _, ...tallies } = state.tallies;
      const { [slotId]: __, ...proposals } = state.proposals;
      return { tallies, proposals };
    }),
}));
