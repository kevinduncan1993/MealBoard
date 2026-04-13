import { create } from 'zustand';
import { Circle, CircleMember } from '@/types';

interface CircleState {
  activeCircle: Circle | null;
  members: CircleMember[];
  setActiveCircle: (circle: Circle | null) => void;
  setMembers: (members: CircleMember[]) => void;
}

export const useCircleStore = create<CircleState>((set) => ({
  activeCircle: null,
  members: [],
  setActiveCircle: (circle) => set({ activeCircle: circle }),
  setMembers: (members) => set({ members }),
}));
