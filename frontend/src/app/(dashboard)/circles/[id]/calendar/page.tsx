'use client';

import { useParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { mealsApi, votesApi, recipesApi } from '@/lib/api';
import { useSocket } from '@/hooks/useSocket';
import { getCurrentWeekStart, getWeekDates } from '@/lib/utils';
import { MealSlot } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus, Trash2, CheckCircle, Clock, X, ChefHat } from 'lucide-react';

const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snack'] as const;

type ModalTarget =
  | { mode: 'new'; date: string; mealType: string }
  | { mode: 'existing'; slot: MealSlot };

// ── Meal Picker Modal ──────────────────────────────────────────────────────────
function MealModal({
  target,
  circleId,
  onClose,
  onDone,
}: {
  target: ModalTarget;
  circleId: string;
  onClose: () => void;
  onDone: () => void;
}) {
  const [selectedRecipeId, setSelectedRecipeId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  const slotId = target.mode === 'existing' ? target.slot.id : null;

  const { data: voteData } = useQuery({
    queryKey: ['votes', slotId],
    queryFn: () => votesApi.results(slotId!),
    enabled: !!slotId,
    retry: false,
  });

  const { data: recipes = [] } = useQuery({
    queryKey: ['recipes', 'all'],
    queryFn: () => recipesApi.list(),
  });

  const proposals = voteData?.proposals ?? [];
  const tally = voteData?.tally ?? {};
  const sortedProposals = [...proposals].sort(
    (a, b) => (tally[b.id]?.total_score ?? 0) - (tally[a.id]?.total_score ?? 0)
  );

  const confirmMutation = useMutation({
    mutationFn: async (recipeId: string) => {
      if (target.mode === 'new') {
        const slot = await mealsApi.createSlot(circleId, {
          date: target.date,
          meal_type: target.mealType,
        });
        return mealsApi.confirm(slot.id, recipeId);
      } else {
        return mealsApi.confirm(target.slot.id, recipeId);
      }
    },
    onSuccess: () => { onDone(); onClose(); },
    onError: (err: any) => {
      setError(err?.message || 'Something went wrong. Please try again.');
    },
  });

  const filteredRecipes = recipes.filter((r) =>
    r.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <Card
        className="w-full max-w-md max-h-[80vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
          <CardTitle className="text-base">
            {target.mode === 'new'
              ? `Add meal — ${target.mealType}`
              : 'Change confirmed meal'}
          </CardTitle>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="h-4 w-4" />
          </button>
        </CardHeader>

        <CardContent className="flex-1 overflow-y-auto space-y-4">
          {error && (
            <p className="text-sm text-destructive bg-destructive/10 px-3 py-2 rounded-md">{error}</p>
          )}

          {sortedProposals.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">Proposed & voted</p>
              {sortedProposals.map((proposal) => {
                const upvotes = tally[proposal.id]?.upvotes ?? 0;
                const isSelected = selectedRecipeId === proposal.recipe_id;
                return (
                  <button
                    key={proposal.id}
                    onClick={() => setSelectedRecipeId(proposal.recipe_id)}
                    className={`w-full text-left p-3 rounded-lg border transition-colors ${
                      isSelected ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">{proposal.recipe_title}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">{upvotes} votes</span>
                        {isSelected && <CheckCircle className="h-4 w-4 text-primary" />}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground">
              {sortedProposals.length > 0 ? 'Or pick any recipe' : 'Pick a recipe'}
            </p>
            <input
              className="w-full border rounded-md px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-primary bg-background"
              placeholder="Search your recipes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              autoFocus
            />
            <div className="space-y-1 max-h-52 overflow-y-auto">
              {filteredRecipes.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">
                  {search ? 'No recipes match your search' : 'No recipes yet — create some first!'}
                </p>
              ) : (
                filteredRecipes.map((r) => {
                  const isSelected = selectedRecipeId === r.id;
                  return (
                    <button
                      key={r.id}
                      onClick={() => setSelectedRecipeId(r.id)}
                      className={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors flex items-center gap-2 ${
                        isSelected ? 'bg-primary/10 text-primary font-medium' : 'hover:bg-muted'
                      }`}
                    >
                      <ChefHat className="h-3.5 w-3.5 flex-shrink-0" />
                      <span className="flex-1 truncate">{r.title}</span>
                      {isSelected && <CheckCircle className="h-3.5 w-3.5 flex-shrink-0" />}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </CardContent>

        <div className="p-4 border-t flex gap-2">
          <Button variant="outline" onClick={onClose} className="flex-1">Cancel</Button>
          <Button
            className="flex-1"
            disabled={!selectedRecipeId || confirmMutation.isPending}
            onClick={() => selectedRecipeId && confirmMutation.mutate(selectedRecipeId)}
          >
            {confirmMutation.isPending ? 'Saving...' : 'Confirm Meal'}
          </Button>
        </div>
      </Card>
    </div>
  );
}

// ── Slot Cell ──────────────────────────────────────────────────────────────────
function SlotCell({
  date,
  mealType,
  slot,
  onOpen,
  onDelete,
}: {
  date: string;
  mealType: string;
  slot?: MealSlot;
  onOpen: (target: ModalTarget) => void;
  onDelete: (slotId: string) => void;
}) {
  if (!slot) {
    return (
      <button
        className="w-full h-16 border border-dashed rounded-md hover:border-primary hover:bg-primary/5 transition-colors flex flex-col items-center justify-center gap-1 text-muted-foreground hover:text-primary"
        onClick={() => onOpen({ mode: 'new', date, mealType })}
      >
        <Plus className="h-4 w-4" />
        <span className="text-xs">Add meal</span>
      </button>
    );
  }

  return (
    <div className="w-full min-h-16 border rounded-md p-2 space-y-1.5 bg-card">
      <div className="flex items-center justify-between">
        <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${
          slot.status === 'confirmed'
            ? 'bg-green-100 text-green-700 border-green-200'
            : slot.status === 'voting'
            ? 'bg-yellow-100 text-yellow-700 border-yellow-200'
            : 'bg-muted text-muted-foreground border-border'
        }`}>
          {slot.status}
        </span>
        <button
          className="text-muted-foreground hover:text-destructive"
          onClick={() => onDelete(slot.id)}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {slot.status === 'confirmed' ? (
        <button
          onClick={() => onOpen({ mode: 'existing', slot })}
          className="w-full text-xs text-green-700 font-medium text-left hover:underline"
        >
          ✓ Confirmed — change?
        </button>
      ) : (
        <button
          onClick={() => onOpen({ mode: 'existing', slot })}
          className="w-full flex items-center justify-center gap-1.5 py-1 rounded-md text-xs font-medium bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
        >
          <CheckCircle className="h-3.5 w-3.5" />
          Confirm meal
        </button>
      )}

      {slot.voting_deadline && (
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <Clock className="h-3 w-3" />
          {new Date(slot.voting_deadline).toLocaleDateString()}
        </div>
      )}
    </div>
  );
}

// ── Calendar Page ──────────────────────────────────────────────────────────────
export default function CalendarPage() {
  const { id: circleId } = useParams<{ id: string }>();
  useSocket(circleId);
  const queryClient = useQueryClient();
  const [weekStart, setWeekStart] = useState(getCurrentWeekStart());
  const [modalTarget, setModalTarget] = useState<ModalTarget | null>(null);
  const weekDates = getWeekDates(weekStart);

  const { data: slots, isLoading } = useQuery({
    queryKey: ['slots', circleId, weekStart],
    queryFn: () => mealsApi.slots(circleId, weekStart),
  });

  const deleteMutation = useMutation({
    mutationFn: (slotId: string) => mealsApi.deleteSlot(circleId, slotId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['slots', circleId, weekStart] }),
  });

  const getSlot = (date: string, mealType: string) =>
    slots?.find((s) => s.date.slice(0, 10) === date && s.meal_type === mealType);

  if (isLoading) return <div className="animate-pulse">Loading calendar...</div>;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {modalTarget && (
        <MealModal
          target={modalTarget}
          circleId={circleId}
          onClose={() => setModalTarget(null)}
          onDone={() => queryClient.invalidateQueries({ queryKey: ['slots', circleId, weekStart] })}
        />
      )}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Meal Calendar</h1>
          <p className="text-muted-foreground">Plan your week</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => {
            const d = new Date(weekStart);
            d.setDate(d.getDate() - 7);
            setWeekStart(d.toISOString().slice(0, 10));
          }}>← Prev</Button>
          <span className="text-sm font-medium px-2">
            Week of {new Date(weekStart + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
          </span>
          <Button variant="outline" size="sm" onClick={() => {
            const d = new Date(weekStart);
            d.setDate(d.getDate() + 7);
            setWeekStart(d.toISOString().slice(0, 10));
          }}>Next →</Button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className="text-left p-3 bg-muted rounded-tl-md w-28">Meal</th>
              {weekDates.map((date) => (
                <th key={date} className="text-center p-3 bg-muted text-sm font-medium min-w-[120px]">
                  {new Date(date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {MEAL_TYPES.map((mealType) => (
              <tr key={mealType} className="border-b">
                <td className="p-3 capitalize font-medium text-sm text-muted-foreground bg-muted/30">
                  {mealType}
                </td>
                {weekDates.map((date) => (
                  <td key={date} className="p-2 align-top">
                    <SlotCell
                      date={date}
                      mealType={mealType}
                      slot={getSlot(date, mealType)}
                      onOpen={setModalTarget}
                      onDelete={(slotId) => deleteMutation.mutate(slotId)}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-muted-foreground text-center">
        Click any empty cell to add a meal. Click <strong>Confirm meal</strong> on existing slots.
      </p>
    </div>
  );
}
