'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { recipesApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Plus, Trash2, X } from 'lucide-react';

const DIETARY_TAGS = ['vegan', 'vegetarian', 'gluten-free', 'dairy-free', 'keto', 'paleo', 'nut-free', 'low-carb', 'halal', 'kosher'];
const CUISINES = ['Italian', 'Mexican', 'Asian', 'American', 'Mediterranean', 'Indian', 'French', 'Japanese', 'Thai', 'Other'];

export default function NewRecipePage() {
  const router = useRouter();
  const [form, setForm] = useState({
    title: '',
    description: '',
    cuisine_type: '',
    prep_time_minutes: '',
    cook_time_minutes: '',
    servings: '4',
    estimated_cost: '',
    calories: '',
    is_public: false,
  });
  const [ingredients, setIngredients] = useState([{ name: '', quantity: '', unit: '' }]);
  const [steps, setSteps] = useState(['']);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  const createMutation = useMutation({
    mutationFn: () => recipesApi.create({
      title: form.title,
      description: form.description || undefined,
      cuisine_type: form.cuisine_type || undefined,
      prep_time_minutes: form.prep_time_minutes ? parseInt(form.prep_time_minutes) : undefined,
      cook_time_minutes: form.cook_time_minutes ? parseInt(form.cook_time_minutes) : undefined,
      servings: parseInt(form.servings) || 4,
      estimated_cost: form.estimated_cost ? parseFloat(form.estimated_cost) as any : undefined,
      is_public: form.is_public,
      dietary_tags: selectedTags,
      ingredients: ingredients.filter((i) => i.name).map((i) => ({
        name: i.name,
        quantity: parseFloat(i.quantity) || 0,
        unit: i.unit,
      })),
      steps: steps.filter((s) => s.trim()),
      nutrition: form.calories ? { calories: parseInt(form.calories) } : {},
    }),
    onSuccess: (recipe) => {
      router.push(`/recipes/${recipe.id}`);
    },
  });

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Create Recipe</h1>
        <p className="text-muted-foreground">Share your meal with your circles</p>
      </div>

      {createMutation.error && (
        <div className="text-sm text-destructive bg-destructive/10 rounded p-3">
          {(createMutation.error as any).message}
        </div>
      )}

      {/* Basic Info */}
      <Card>
        <CardHeader><CardTitle>Basic Info</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Recipe Title *</Label>
            <Input placeholder="Spaghetti Carbonara" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label>Description</Label>
            <textarea
              className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none h-24"
              placeholder="A classic Italian pasta dish..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Cuisine</Label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={form.cuisine_type}
                onChange={(e) => setForm({ ...form, cuisine_type: e.target.value })}
              >
                <option value="">Select...</option>
                {CUISINES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <Label>Servings</Label>
              <Input type="number" min="1" value={form.servings} onChange={(e) => setForm({ ...form, servings: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Prep Time (min)</Label>
              <Input type="number" min="0" value={form.prep_time_minutes} onChange={(e) => setForm({ ...form, prep_time_minutes: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Cook Time (min)</Label>
              <Input type="number" min="0" value={form.cook_time_minutes} onChange={(e) => setForm({ ...form, cook_time_minutes: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Calories (per serving)</Label>
              <Input type="number" min="0" placeholder="e.g. 450" value={form.calories} onChange={(e) => setForm({ ...form, calories: e.target.value })} />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="is_public"
              checked={form.is_public}
              onChange={(e) => setForm({ ...form, is_public: e.target.checked })}
              className="h-4 w-4 accent-primary"
            />
            <Label htmlFor="is_public">Make this recipe public</Label>
          </div>
        </CardContent>
      </Card>

      {/* Dietary Tags */}
      <Card>
        <CardHeader><CardTitle>Dietary Tags</CardTitle></CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {DIETARY_TAGS.map((tag) => (
              <button
                key={tag}
                onClick={() => setSelectedTags((prev) =>
                  prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
                )}
                className={`px-3 py-1 rounded-full text-sm border transition-colors ${
                  selectedTags.includes(tag)
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'border-input hover:border-primary'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Ingredients */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Ingredients</CardTitle>
            <Button variant="outline" size="sm" onClick={() => setIngredients([...ingredients, { name: '', quantity: '', unit: '' }])}>
              <Plus className="h-3 w-3 mr-1" /> Add
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-2">
          {ingredients.map((ing, i) => (
            <div key={i} className="flex gap-2">
              <Input placeholder="Ingredient name" value={ing.name} onChange={(e) => {
                const updated = [...ingredients]; updated[i] = { ...ing, name: e.target.value }; setIngredients(updated);
              }} className="flex-1" />
              <Input placeholder="Qty" type="number" value={ing.quantity} onChange={(e) => {
                const updated = [...ingredients]; updated[i] = { ...ing, quantity: e.target.value }; setIngredients(updated);
              }} className="w-20" />
              <Input placeholder="Unit" value={ing.unit} onChange={(e) => {
                const updated = [...ingredients]; updated[i] = { ...ing, unit: e.target.value }; setIngredients(updated);
              }} className="w-20" />
              <Button variant="ghost" size="icon" onClick={() => setIngredients(ingredients.filter((_, j) => j !== i))} className="text-muted-foreground hover:text-destructive">
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Steps */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Instructions</CardTitle>
            <Button variant="outline" size="sm" onClick={() => setSteps([...steps, ''])}>
              <Plus className="h-3 w-3 mr-1" /> Add Step
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-2">
          {steps.map((step, i) => (
            <div key={i} className="flex gap-2 items-start">
              <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary flex-shrink-0 mt-1.5">
                {i + 1}
              </div>
              <textarea
                className="flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none h-16"
                placeholder={`Step ${i + 1}...`}
                value={step}
                onChange={(e) => { const updated = [...steps]; updated[i] = e.target.value; setSteps(updated); }}
              />
              <Button variant="ghost" size="icon" onClick={() => setSteps(steps.filter((_, j) => j !== i))} className="text-muted-foreground hover:text-destructive mt-1">
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="flex gap-3 pb-6">
        <Button onClick={() => createMutation.mutate()} disabled={!form.title || createMutation.isPending} className="flex-1">
          {createMutation.isPending ? 'Creating...' : 'Create Recipe'}
        </Button>
        <Button variant="outline" onClick={() => router.back()}>Cancel</Button>
      </div>
    </div>
  );
}
