'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { recipesApi } from '@/lib/api';
import { RecipeOfWeekEntry } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Trophy, ThumbsUp, Clock, Flame, Medal, Crown } from 'lucide-react';

export default function RecipeOfWeekPage() {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['recipe-of-week'],
    queryFn: recipesApi.recipeOfWeek,
  });

  const voteMutation = useMutation({
    mutationFn: (recipeId: string) => recipesApi.voteRecipeOfWeek(recipeId),
    onSuccess: (updated) => {
      queryClient.setQueryData(['recipe-of-week'], (old: typeof data) => ({
        ...old,
        leaderboard: updated.leaderboard,
        userVote: updated.userVote,
      }));
    },
  });

  const leaderboard = data?.leaderboard ?? [];
  const userVote = data?.userVote ?? null;
  const weekStart = data?.weekStart;

  const topRecipe = leaderboard[0];
  const totalVotes = leaderboard.reduce((sum, r) => sum + r.week_votes, 0);

  const rankIcon = (i: number) => {
    if (i === 0) return <Crown className="h-5 w-5 text-yellow-500" />;
    if (i === 1) return <Medal className="h-5 w-5 text-slate-400" />;
    if (i === 2) return <Medal className="h-5 w-5 text-amber-600" />;
    return <span className="w-5 text-center text-sm font-bold text-muted-foreground">#{i + 1}</span>;
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="flex items-center justify-center gap-2">
          <Trophy className="h-8 w-8 text-yellow-500" />
          <h1 className="text-3xl font-bold">Recipe of the Week</h1>
        </div>
        <p className="text-muted-foreground">
          Vote for your favourite recipe this week. One vote per person — change it anytime!
        </p>
        {weekStart && (
          <p className="text-xs text-muted-foreground">Week of {new Date(weekStart).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>
        )}
      </div>

      {/* Current leader spotlight */}
      {!isLoading && topRecipe && topRecipe.week_votes > 0 && (
        <div className="relative rounded-xl overflow-hidden border-2 border-yellow-400 bg-gradient-to-br from-yellow-50 to-amber-50">
          <div className="absolute top-3 left-3 flex items-center gap-1 bg-yellow-400 text-yellow-900 text-xs font-bold px-2 py-1 rounded-full">
            <Crown className="h-3 w-3" /> Currently Leading
          </div>
          <div className="flex gap-4 p-4 pt-10">
            {topRecipe.image_url ? (
              <div className="w-24 h-24 rounded-lg bg-cover bg-center flex-shrink-0" style={{ backgroundImage: `url(${topRecipe.image_url})` }} />
            ) : (
              <div className="w-24 h-24 rounded-lg bg-gradient-to-br from-orange-100 to-amber-100 flex items-center justify-center text-4xl flex-shrink-0">🍽️</div>
            )}
            <div className="flex-1 min-w-0">
              <h2 className="font-bold text-lg truncate">{topRecipe.title}</h2>
              {topRecipe.description && <p className="text-sm text-muted-foreground line-clamp-2">{topRecipe.description}</p>}
              <div className="flex items-center gap-3 mt-2 text-sm">
                <span className="font-semibold text-yellow-700">{topRecipe.week_votes} vote{topRecipe.week_votes !== 1 ? 's' : ''} this week</span>
                {topRecipe.nutrition?.calories && (
                  <span className="flex items-center gap-1 text-orange-500"><Flame className="h-3 w-3" />{topRecipe.nutrition.calories} kcal</span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Leaderboard */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Card key={i} className="animate-pulse"><CardContent className="h-16 pt-4" /></Card>
          ))}
        </div>
      ) : leaderboard.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <Trophy className="h-12 w-12 mx-auto mb-3 opacity-20" />
          <p className="font-medium">No public recipes yet.</p>
          <p className="text-sm mt-1">Create and publish a recipe to get it on the board!</p>
        </div>
      ) : (
        <div className="space-y-3">
          {leaderboard.map((recipe: RecipeOfWeekEntry, i: number) => {
            const isVoted = userVote === recipe.id;
            const pct = totalVotes > 0 ? Math.round((recipe.week_votes / totalVotes) * 100) : 0;

            return (
              <Card key={recipe.id} className={`transition-all ${isVoted ? 'ring-2 ring-primary border-primary' : ''}`}>
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    {/* Rank */}
                    <div className="flex-shrink-0 w-6 flex justify-center">{rankIcon(i)}</div>

                    {/* Thumbnail */}
                    {recipe.image_url ? (
                      <div className="w-12 h-12 rounded-lg bg-cover bg-center flex-shrink-0" style={{ backgroundImage: `url(${recipe.image_url})` }} />
                    ) : (
                      <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-orange-100 to-amber-100 flex items-center justify-center text-2xl flex-shrink-0">🍽️</div>
                    )}

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <Link href={`/recipes/${recipe.id}`} className="font-medium hover:underline truncate">
                          {recipe.title}
                        </Link>
                        {isVoted && <Badge variant="default" className="text-xs shrink-0">Your vote</Badge>}
                      </div>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1">
                        {recipe.prep_time_minutes && (
                          <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{recipe.prep_time_minutes + (recipe.cook_time_minutes || 0)}m</span>
                        )}
                        {recipe.nutrition?.calories && (
                          <span className="flex items-center gap-1 text-orange-500"><Flame className="h-3 w-3" />{recipe.nutrition.calories} kcal</span>
                        )}
                        {recipe.dietary_tags.slice(0, 2).map((t) => (
                          <Badge key={t} variant="secondary" className="text-xs">{t}</Badge>
                        ))}
                      </div>
                      {/* Vote bar */}
                      {totalVotes > 0 && (
                        <div className="mt-2 flex items-center gap-2">
                          <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                            <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${pct}%` }} />
                          </div>
                          <span className="text-xs text-muted-foreground w-12 text-right">{recipe.week_votes} ({pct}%)</span>
                        </div>
                      )}
                    </div>

                    {/* Vote button */}
                    <Button
                      size="sm"
                      variant={isVoted ? 'default' : 'outline'}
                      onClick={() => voteMutation.mutate(recipe.id)}
                      disabled={voteMutation.isPending}
                      className="flex-shrink-0 gap-1"
                    >
                      <ThumbsUp className="h-3 w-3" />
                      {isVoted ? 'Voted' : 'Vote'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <p className="text-center text-xs text-muted-foreground pb-4">
        Showing top 20 public recipes · Votes reset each Monday
      </p>
    </div>
  );
}
