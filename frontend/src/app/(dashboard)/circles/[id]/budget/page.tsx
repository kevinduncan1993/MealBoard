'use client';

import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { circlesApi, mealsApi, recipesApi } from '@/lib/api';
import { getCurrentWeekStart } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { DollarSign, TrendingUp } from 'lucide-react';
import { MealSlot, Recipe } from '@/types';

export default function BudgetPage() {
  const { id: circleId } = useParams<{ id: string }>();
  const weekStart = getCurrentWeekStart();

  const { data: circle } = useQuery({
    queryKey: ['circle', circleId],
    queryFn: () => circlesApi.get(circleId),
  });

  const { data: slots } = useQuery({
    queryKey: ['slots', circleId, weekStart],
    queryFn: () => mealsApi.slots(circleId, weekStart),
  });

  const confirmedSlots = slots?.filter((s) => s.status === 'confirmed' && s.confirmed_recipe_id) || [];
  const budget = circle?.weekly_budget ? parseFloat(circle.weekly_budget) : null;

  // In a real app we'd fetch recipe costs — use estimated_cost from recipe
  const estimatedSpend = confirmedSlots.length * 8.50; // Placeholder average
  const pct = budget ? Math.min((estimatedSpend / budget) * 100, 100) : 0;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Budget Tracker</h1>
        <p className="text-muted-foreground">Weekly food budget overview</p>
      </div>

      {!budget ? (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center">
            <DollarSign className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">No budget set for this circle.</p>
            <p className="text-sm text-muted-foreground mt-1">Update circle settings to set a weekly budget.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Weekly Budget
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-end justify-between mb-2">
                <div>
                  <p className="text-3xl font-bold">${estimatedSpend.toFixed(2)}</p>
                  <p className="text-sm text-muted-foreground">estimated spend</p>
                </div>
                <div className="text-right">
                  <p className="text-xl font-semibold text-muted-foreground">${budget.toFixed(2)}</p>
                  <p className="text-sm text-muted-foreground">budget</p>
                </div>
              </div>
              <Progress
                value={pct}
                className={pct > 90 ? '[&>div]:bg-destructive' : pct > 70 ? '[&>div]:bg-yellow-500' : ''}
              />
              <p className="text-sm text-muted-foreground">
                ${(budget - estimatedSpend).toFixed(2)} remaining ({(100 - pct).toFixed(0)}%)
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Meal Breakdown</CardTitle>
            </CardHeader>
            <CardContent>
              {confirmedSlots.length === 0 ? (
                <p className="text-sm text-muted-foreground">No confirmed meals this week.</p>
              ) : (
                <div className="space-y-2">
                  {confirmedSlots.map((slot) => (
                    <div key={slot.id} className="flex items-center justify-between py-2 border-b last:border-0">
                      <div>
                        <p className="text-sm font-medium capitalize">{slot.meal_type}</p>
                        <p className="text-xs text-muted-foreground">{slot.date}</p>
                      </div>
                      <span className="text-sm font-medium">~$8.50</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
