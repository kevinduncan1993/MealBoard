'use client';

import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { recipesApi, circlesApi, favoritesApi } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { Recipe } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Clock, Users, ThumbsUp, ChefHat, ArrowLeft, Utensils, Flame, Heart } from 'lucide-react';

export default function RecipePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const [servingScale, setServingScale] = useState(1);
  const [cookMode, setCookMode] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);

  const { data: recipe, isLoading } = useQuery({
    queryKey: ['recipe', id],
    queryFn: () => recipesApi.get(id),
  });

  const { data: circles } = useQuery({
    queryKey: ['circles'],
    queryFn: circlesApi.list,
  });

  const { data: favData } = useQuery({
    queryKey: ['favorite', id],
    queryFn: () => favoritesApi.check(id),
    enabled: !!id,
  });

  const favMutation = useMutation({
    mutationFn: () => favoritesApi.toggle(id),
    onSuccess: (res) => {
      queryClient.setQueryData(['favorite', id], { favorited: res.favorited });
      queryClient.invalidateQueries({ queryKey: ['favorites'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => recipesApi.delete(id),
    onSuccess: () => router.push('/recipes'),
  });

  if (isLoading) return <div className="animate-pulse p-8">Loading recipe...</div>;
  if (!recipe) return <div className="p-8">Recipe not found</div>;

  const totalTime = (recipe.prep_time_minutes || 0) + (recipe.cook_time_minutes || 0);
  const isOwner = recipe.author_id === user?.id;

  const scaledIngredients = recipe.ingredients.map((ing) => ({
    ...ing,
    quantity: +(ing.quantity * servingScale).toFixed(2),
  }));

  if (cookMode) {
    const step = recipe.steps[currentStep];
    return (
      <div className="max-w-2xl mx-auto min-h-screen flex flex-col p-6">
        <div className="flex items-center justify-between mb-8">
          <Button variant="ghost" onClick={() => setCookMode(false)}>← Exit Cook Mode</Button>
          <span className="text-sm text-muted-foreground">Step {currentStep + 1} of {recipe.steps.length}</span>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center text-center">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-2xl font-bold text-primary mb-6">
            {currentStep + 1}
          </div>
          <p className="text-xl leading-relaxed">{step}</p>
        </div>
        <div className="flex gap-4">
          <Button variant="outline" className="flex-1" onClick={() => setCurrentStep(Math.max(0, currentStep - 1))} disabled={currentStep === 0}>
            ← Previous
          </Button>
          {currentStep < recipe.steps.length - 1 ? (
            <Button className="flex-1" onClick={() => setCurrentStep(currentStep + 1)}>Next →</Button>
          ) : (
            <Button className="flex-1 bg-green-600 hover:bg-green-700" onClick={() => setCookMode(false)}>Done! 🎉</Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Button variant="ghost" onClick={() => router.back()} className="gap-2">
        <ArrowLeft className="h-4 w-4" /> Back
      </Button>

      {/* Header */}
      <div className="space-y-4">
        {recipe.image_url ? (
          <div className="h-64 rounded-xl bg-cover bg-center" style={{ backgroundImage: `url(${recipe.image_url})` }} />
        ) : (
          <div className="h-64 rounded-xl bg-gradient-to-br from-orange-100 to-amber-100 flex items-center justify-center text-8xl">🍽️</div>
        )}

        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold">{recipe.title}</h1>
            {recipe.description && <p className="text-muted-foreground mt-1">{recipe.description}</p>}
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() => favMutation.mutate()}
              variant="outline"
              className={`gap-2 ${favData?.favorited ? 'text-red-500 border-red-300' : ''}`}
            >
              <Heart className={`h-4 w-4 ${favData?.favorited ? 'fill-current' : ''}`} />
              {favData?.favorited ? 'Saved' : 'Save'}
            </Button>
            <Button onClick={() => setCookMode(true)} variant="outline" className="gap-2">
              <ChefHat className="h-4 w-4" /> Cook Mode
            </Button>
            {isOwner && (
              <Button variant="destructive" size="sm" onClick={() => deleteMutation.mutate()}>Delete</Button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-6 text-sm text-muted-foreground">
          {totalTime > 0 && <span className="flex items-center gap-1"><Clock className="h-4 w-4" />{totalTime} min</span>}
          <span className="flex items-center gap-1"><Users className="h-4 w-4" />{recipe.servings} servings</span>
          <span className="flex items-center gap-1"><ThumbsUp className="h-4 w-4" />{recipe.vote_count} votes</span>
          {recipe.nutrition?.calories && (
            <span className="flex items-center gap-1 text-orange-500 font-semibold">
              <Flame className="h-4 w-4" />{recipe.nutrition.calories} kcal / serving
            </span>
          )}
          {recipe.cuisine_type && <Badge variant="outline">{recipe.cuisine_type}</Badge>}
        </div>

        <div className="flex flex-wrap gap-2">
          {recipe.dietary_tags.map((tag) => (
            <Badge key={tag} variant="secondary">{tag}</Badge>
          ))}
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Ingredients */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Ingredients</CardTitle>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Scale:</span>
                <button onClick={() => setServingScale(Math.max(0.5, servingScale - 0.5))} className="w-7 h-7 rounded-full border flex items-center justify-center hover:bg-muted">-</button>
                <span className="text-sm font-medium w-8 text-center">{servingScale}x</span>
                <button onClick={() => setServingScale(servingScale + 0.5)} className="w-7 h-7 rounded-full border flex items-center justify-center hover:bg-muted">+</button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {scaledIngredients.map((ing, i) => (
                <li key={i} className="flex items-center justify-between text-sm py-1 border-b last:border-0">
                  <span>{ing.name}</span>
                  <span className="text-muted-foreground">{ing.quantity} {ing.unit}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        {/* Nutrition */}
        {Object.keys(recipe.nutrition).length > 0 && (
          <Card>
            <CardHeader><CardTitle>Nutrition (per serving)</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-2">
                {Object.entries(recipe.nutrition).map(([key, val]) => (
                  <div key={key} className="flex justify-between text-sm">
                    <span className="capitalize text-muted-foreground">{key}</span>
                    <span className="font-medium">{val}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Steps */}
      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><Utensils className="h-5 w-5" />Instructions</CardTitle></CardHeader>
        <CardContent>
          <ol className="space-y-4">
            {recipe.steps.map((step, i) => (
              <li key={i} className="flex gap-4">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary flex-shrink-0">
                  {i + 1}
                </div>
                <p className="text-sm pt-1 leading-relaxed">{step}</p>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>

      {/* Propose to Circle */}
      {circles && circles.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Propose to a Circle</CardTitle></CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-3">Suggest this recipe for a meal slot in one of your circles.</p>
            <div className="flex flex-wrap gap-2">
              {circles.map((circle) => (
                <Button key={circle.id} variant="outline" size="sm" onClick={() => router.push(`/circles/${circle.id}/calendar`)}>
                  {circle.name}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
