import { query } from '../config/database';
import { getPantryItems, clearGroceryList, upsertGroceryItem, GroceryItem } from '../models/grocery';
import { GroceryItem as GroceryItemType } from '../models/grocery';

const CATEGORY_MAP: Record<string, GroceryItemType['category']> = {
  // produce
  tomato: 'produce', lettuce: 'produce', onion: 'produce', garlic: 'produce',
  carrot: 'produce', broccoli: 'produce', spinach: 'produce', pepper: 'produce',
  potato: 'produce', cucumber: 'produce', zucchini: 'produce', mushroom: 'produce',
  // dairy
  milk: 'dairy', cheese: 'dairy', butter: 'dairy', cream: 'dairy', yogurt: 'dairy', egg: 'dairy',
  // protein
  chicken: 'protein', beef: 'protein', pork: 'protein', fish: 'protein', salmon: 'protein',
  shrimp: 'protein', tofu: 'protein', lentil: 'protein', bean: 'protein',
  // frozen
  'frozen peas': 'frozen', 'frozen corn': 'frozen',
};

function categorize(name: string): GroceryItemType['category'] {
  const lower = name.toLowerCase();
  for (const [key, cat] of Object.entries(CATEGORY_MAP)) {
    if (lower.includes(key)) return cat;
  }
  return 'pantry';
}

export async function aggregateGroceries(circleId: string, weekStart: string): Promise<void> {
  const weekEnd = addDays(weekStart, 6);

  // Get confirmed meal slots for the week
  const { rows: slots } = await query(
    `SELECT ms.id, ms.confirmed_recipe_id
     FROM meal_slots ms
     WHERE ms.circle_id = $1
       AND ms.date BETWEEN $2 AND $3
       AND ms.status = 'confirmed'
       AND ms.confirmed_recipe_id IS NOT NULL`,
    [circleId, weekStart, weekEnd]
  );

  if (!slots.length) return;

  const recipeIds = slots.map((s: any) => s.confirmed_recipe_id);

  // Get ingredients from all confirmed recipes
  const { rows: recipes } = await query<{ id: string; ingredients: unknown }>(
    `SELECT id, ingredients FROM recipes WHERE id = ANY($1::uuid[])`,
    [recipeIds]
  );

  // Get pantry items to exclude
  const pantryItems = await getPantryItems(circleId);
  const pantryNames = new Set(pantryItems.map((p) => p.name.toLowerCase()));

  // Aggregate ingredients
  const aggregated = new Map<string, { quantity: number; unit: string; recipeIds: string[] }>();

  for (const recipe of recipes) {
    const ingredients: Array<{ name: string; quantity: number; unit: string }> =
      typeof recipe.ingredients === 'string'
        ? JSON.parse(recipe.ingredients as string)
        : (recipe.ingredients as Array<{ name: string; quantity: number; unit: string }>);

    for (const ing of ingredients) {
      const key = ing.name.toLowerCase().trim();
      if (pantryNames.has(key)) continue; // Skip pantry items

      if (aggregated.has(key)) {
        const existing = aggregated.get(key)!;
        if (existing.unit === ing.unit) {
          existing.quantity += ing.quantity;
        }
        if (!existing.recipeIds.includes(recipe.id)) {
          existing.recipeIds.push(recipe.id);
        }
      } else {
        aggregated.set(key, {
          quantity: ing.quantity,
          unit: ing.unit,
          recipeIds: [recipe.id],
        });
      }
    }
  }

  // Clear existing and re-insert
  await clearGroceryList(circleId, weekStart);

  for (const [name, data] of aggregated) {
    await upsertGroceryItem(circleId, weekStart, {
      name: name.charAt(0).toUpperCase() + name.slice(1),
      quantity: data.quantity,
      unit: data.unit,
      category: categorize(name),
      source_recipe_ids: data.recipeIds,
    });
  }
}

function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}
