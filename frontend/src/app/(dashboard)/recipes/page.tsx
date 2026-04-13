'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { recipesApi, favoritesApi } from '@/lib/api';
import { Recipe } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Plus, Search, Clock, Users, ThumbsUp, Shuffle, Trophy, Flame, Heart } from 'lucide-react';

const DIETARY_TAGS = ['vegan', 'vegetarian', 'gluten-free', 'dairy-free', 'keto', 'paleo', 'nut-free'];

export default function RecipesPage() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [surpriseLoading, setSurpriseLoading] = useState(false);
  const [tab, setTab] = useState<'all' | 'favorites'>('all');

  const { data: recipes, isLoading } = useQuery({
    queryKey: ['recipes', search, selectedTags],
    queryFn: () => recipesApi.list({
      search: search || undefined,
      tags: selectedTags.join(',') || undefined,
    }),
    enabled: tab === 'all',
  });

  const { data: favorites, isLoading: favLoading } = useQuery({
    queryKey: ['favorites'],
    queryFn: favoritesApi.list,
    enabled: tab === 'favorites',
  });

  const displayedRecipes = tab === 'favorites' ? (favorites ?? []) : (recipes ?? []);
  const displayLoading = tab === 'favorites' ? favLoading : isLoading;

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSurpriseMe = async () => {
    setSurpriseLoading(true);
    try {
      const recipe = await recipesApi.random();
      router.push(`/recipes/${recipe.id}`);
    } catch {
      setSurpriseLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Tabs */}
      <div className="flex gap-1 bg-muted rounded-lg p-1 w-fit">
        <button onClick={() => setTab('all')} className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${tab === 'all' ? 'bg-background shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}>All Recipes</button>
        <button onClick={() => setTab('favorites')} className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors flex items-center gap-1.5 ${tab === 'favorites' ? 'bg-background shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}>
          <Heart className="h-3.5 w-3.5" /> Favorites
        </button>
      </div>

      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-bold">Recipes</h1>
          <p className="text-muted-foreground">Discover and create meal ideas</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Link href="/recipes/recipe-of-week">
            <Button variant="outline" className="gap-2">
              <Trophy className="h-4 w-4 text-yellow-500" />
              Recipe of the Week
            </Button>
          </Link>
          <Button variant="outline" onClick={handleSurpriseMe} disabled={surpriseLoading} className="gap-2">
            <Shuffle className="h-4 w-4" />
            {surpriseLoading ? 'Finding...' : 'Surprise Me'}
          </Button>
          <Link href="/recipes/new">
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              New Recipe
            </Button>
          </Link>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search recipes..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {DIETARY_TAGS.map((tag) => (
            <button
              key={tag}
              onClick={() => toggleTag(tag)}
              className={`px-3 py-1 rounded-full text-sm border transition-colors ${
                selectedTags.includes(tag)
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'border-input hover:border-primary hover:text-primary'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      {displayLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="animate-pulse">
              <div className="h-48 bg-muted rounded-t-lg" />
              <CardContent className="pt-4 space-y-2">
                <div className="h-5 bg-muted rounded w-3/4" />
                <div className="h-4 bg-muted rounded w-1/2" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : displayedRecipes.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          {tab === 'favorites' ? 'No saved recipes yet. Tap the heart on any recipe to save it.' : 'No recipes found. Try adjusting your search or filters.'}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {displayedRecipes.map((recipe: Recipe) => (
            <Link key={recipe.id} href={`/recipes/${recipe.id}`}>
              <Card className="hover:shadow-md transition-shadow cursor-pointer overflow-hidden h-full">
                {recipe.image_url ? (
                  <div className="h-48 bg-cover bg-center" style={{ backgroundImage: `url(${recipe.image_url})` }} />
                ) : (
                  <div className="h-48 bg-gradient-to-br from-orange-100 to-amber-100 flex items-center justify-center text-6xl">
                    🍽️
                  </div>
                )}
                <CardHeader className="pb-2">
                  <CardTitle className="text-base line-clamp-2">{recipe.title}</CardTitle>
                  {recipe.description && (
                    <CardDescription className="line-clamp-2">{recipe.description}</CardDescription>
                  )}
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    {recipe.prep_time_minutes && (
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {recipe.prep_time_minutes + (recipe.cook_time_minutes || 0)} min
                      </span>
                    )}
                    <span className="flex items-center gap-1">
                      <Users className="h-3 w-3" />
                      {recipe.servings} servings
                    </span>
                    <span className="flex items-center gap-1">
                      <ThumbsUp className="h-3 w-3" />
                      {recipe.vote_count}
                    </span>
                    {recipe.nutrition?.calories && (
                      <span className="flex items-center gap-1 text-orange-500 font-medium">
                        <Flame className="h-3 w-3" />
                        {recipe.nutrition.calories} kcal
                      </span>
                    )}
                  </div>
                  {recipe.dietary_tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {recipe.dietary_tags.slice(0, 3).map((tag) => (
                        <Badge key={tag} variant="secondary" className="text-xs">{tag}</Badge>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
