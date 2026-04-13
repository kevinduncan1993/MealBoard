'use client';

import { useParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { mealsApi, recipesApi } from '@/lib/api';
import { useSocket } from '@/hooks/useSocket';
import { useVoting } from '@/hooks/useVoting';
import { getCurrentWeekStart } from '@/lib/utils';
import { MealSlot, Proposal, Recipe } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ThumbsUp, ThumbsDown, Shuffle, ChevronDown, ChevronUp } from 'lucide-react';

function SlotVoteCard({ slot, circleId }: { slot: MealSlot; circleId: string }) {
  const [expanded, setExpanded] = useState(false);
  const { tally, proposals, userVotes, castVote } = useVoting(slot.id);

  const maxScore = Math.max(...Object.values(tally).map((t) => t.upvotes), 1);

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">
            {new Date(slot.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
            {' — '}
            <span className="capitalize">{slot.meal_type}</span>
          </CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant={slot.status === 'confirmed' ? 'success' : slot.status === 'voting' ? 'warning' : 'outline'}>
              {slot.status}
            </Badge>
            <Button variant="ghost" size="icon" onClick={() => setExpanded(!expanded)}>
              {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </Button>
          </div>
        </div>
      </CardHeader>

      {expanded && (
        <CardContent className="space-y-3">
          {proposals.length === 0 ? (
            <p className="text-sm text-muted-foreground">No proposals yet. Propose a recipe from the recipe page!</p>
          ) : (
            proposals.map((proposal: Proposal) => {
              const t = tally[proposal.id];
              const userVote = userVotes.find((v) => v.proposal_id === proposal.id);
              const pct = maxScore > 0 ? ((t?.upvotes || 0) / maxScore) * 100 : 0;

              return (
                <div key={proposal.id} className="border rounded-lg p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-sm">{proposal.recipe_title}</span>
                    <span className="text-xs text-muted-foreground">{t?.upvotes || 0} votes</span>
                  </div>
                  <Progress value={pct} className="h-2" />
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant={userVote?.vote_type === 'upvote' ? 'default' : 'outline'}
                      onClick={() => castVote.mutate({ proposal_id: proposal.id, vote_type: 'upvote' })}
                      disabled={slot.status === 'confirmed' || castVote.isPending}
                    >
                      <ThumbsUp className="h-3 w-3 mr-1" />
                      Vote
                    </Button>
                    <Button
                      size="sm"
                      variant={userVote?.vote_type === 'veto' ? 'destructive' : 'outline'}
                      onClick={() => castVote.mutate({ proposal_id: proposal.id, vote_type: 'veto' })}
                      disabled={slot.status === 'confirmed' || castVote.isPending}
                    >
                      <ThumbsDown className="h-3 w-3 mr-1" />
                      Veto
                    </Button>
                    {t?.vetoes ? (
                      <Badge variant="destructive" className="text-xs">{t.vetoes} veto(s)</Badge>
                    ) : null}
                  </div>
                </div>
              );
            })
          )}

          {slot.status === 'voting' && proposals.length > 1 && (
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() => {
                const random = proposals[Math.floor(Math.random() * proposals.length)];
                mealsApi.confirm(slot.id, random.recipe_id);
              }}
            >
              <Shuffle className="h-3 w-3 mr-2" />
              Surprise Me
            </Button>
          )}
        </CardContent>
      )}
    </Card>
  );
}

export default function VotePage() {
  const { id: circleId } = useParams<{ id: string }>();
  useSocket(circleId);

  const weekStart = getCurrentWeekStart();
  const { data: slots, isLoading } = useQuery({
    queryKey: ['slots', circleId, weekStart],
    queryFn: () => mealsApi.slots(circleId, weekStart),
  });

  if (isLoading) return <div className="animate-pulse">Loading...</div>;

  const votingSlots = slots?.filter((s) => s.status !== 'open') || [];

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Vote on Meals</h1>
        <p className="text-muted-foreground">Cast your votes for this week's meal proposals</p>
      </div>

      {votingSlots.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">No active proposals to vote on this week.</p>
            <p className="text-sm text-muted-foreground mt-1">Go to the Calendar to create meal slots and propose recipes.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {votingSlots.map((slot) => (
            <SlotVoteCard key={slot.id} slot={slot} circleId={circleId} />
          ))}
        </div>
      )}
    </div>
  );
}
