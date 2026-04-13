'use client';

import { useEffect, useRef } from 'react';
import { Socket } from 'socket.io-client';
import { getSocket, disconnectSocket } from '@/lib/socket';
import { useAuthStore } from '@/store/authStore';
import { useVoteStore } from '@/store/voteStore';
import { useGroceryStore } from '@/store/groceryStore';
import { TallyResult, GroceryItem, Proposal } from '@/types';

export function useSocket(circleId?: string) {
  const { accessToken } = useAuthStore();
  const { updateTally } = useVoteStore();
  const { updateItem } = useGroceryStore();
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!accessToken) return;
    const socket = getSocket(accessToken);
    socketRef.current = socket;

    if (circleId) {
      socket.emit('join_circle', circleId);

      socket.on('vote_update', (data: { slot_id: string; tally: Record<string, TallyResult> }) => {
        updateTally(data.slot_id, data.tally);
      });

      socket.on('grocery_update', (data: { item: GroceryItem }) => {
        updateItem(data.item);
      });

      socket.on('meal_confirmed', (data: { slot: unknown }) => {
        // Trigger refetch in components
        window.dispatchEvent(new CustomEvent('meal_confirmed', { detail: data }));
      });

      socket.on('proposal_new', (data: { slot_id: string; proposal: Proposal }) => {
        window.dispatchEvent(new CustomEvent('proposal_new', { detail: data }));
      });
    }

    return () => {
      if (circleId) {
        socket.emit('leave_circle', circleId);
        socket.off('vote_update');
        socket.off('grocery_update');
        socket.off('meal_confirmed');
        socket.off('proposal_new');
      }
    };
  }, [accessToken, circleId, updateTally, updateItem]);

  return socketRef.current;
}
