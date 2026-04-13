import { query } from '../config/database';

export interface GroceryItem {
  id: string;
  circle_id: string;
  week_start: string;
  name: string;
  quantity: number | null;
  unit: string | null;
  category: 'produce' | 'dairy' | 'protein' | 'pantry' | 'frozen' | 'other';
  is_checked: boolean;
  checked_by: string | null;
  checked_at: string | null;
  source_recipe_ids: string[];
  created_at: string;
  updated_at: string;
}

export interface PantryItem {
  id: string;
  circle_id: string;
  name: string;
  quantity: number | null;
  unit: string | null;
  expiry_date: string | null;
  category: string;
  added_by: string;
  created_at: string;
  updated_at: string;
}

export async function getGroceryList(circleId: string, weekStart: string): Promise<GroceryItem[]> {
  const { rows } = await query<GroceryItem>(
    `SELECT * FROM grocery_items WHERE circle_id = $1 AND week_start = $2
     ORDER BY category, name`,
    [circleId, weekStart]
  );
  return rows;
}

export async function upsertGroceryItem(
  circleId: string,
  weekStart: string,
  item: Omit<GroceryItem, 'id' | 'circle_id' | 'week_start' | 'is_checked' | 'checked_by' | 'checked_at' | 'created_at' | 'updated_at'>
): Promise<GroceryItem> {
  const { rows } = await query<GroceryItem>(
    `INSERT INTO grocery_items (circle_id, week_start, name, quantity, unit, category, source_recipe_ids)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT DO NOTHING
     RETURNING *`,
    [circleId, weekStart, item.name, item.quantity, item.unit, item.category, item.source_recipe_ids]
  );
  return rows[0];
}

export async function checkGroceryItem(
  id: string,
  circleId: string,
  userId: string,
  checked: boolean
): Promise<GroceryItem | null> {
  const { rows } = await query<GroceryItem>(
    `UPDATE grocery_items SET is_checked = $1, checked_by = $2, checked_at = $3
     WHERE id = $4 AND circle_id = $5 RETURNING *`,
    [checked, checked ? userId : null, checked ? new Date().toISOString() : null, id, circleId]
  );
  return rows[0] || null;
}

export async function clearGroceryList(circleId: string, weekStart: string): Promise<void> {
  await query('DELETE FROM grocery_items WHERE circle_id = $1 AND week_start = $2', [circleId, weekStart]);
}

// Pantry
export async function getPantryItems(circleId: string): Promise<PantryItem[]> {
  const { rows } = await query<PantryItem>(
    'SELECT * FROM pantry_items WHERE circle_id = $1 ORDER BY expiry_date NULLS LAST, name',
    [circleId]
  );
  return rows;
}

export async function createPantryItem(
  circleId: string,
  addedBy: string,
  item: Omit<PantryItem, 'id' | 'circle_id' | 'added_by' | 'created_at' | 'updated_at'>
): Promise<PantryItem> {
  const { rows } = await query<PantryItem>(
    `INSERT INTO pantry_items (circle_id, added_by, name, quantity, unit, expiry_date, category)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
    [circleId, addedBy, item.name, item.quantity, item.unit, item.expiry_date, item.category]
  );
  return rows[0];
}

export async function updatePantryItem(
  id: string,
  circleId: string,
  updates: Partial<Pick<PantryItem, 'name' | 'quantity' | 'unit' | 'expiry_date' | 'category'>>
): Promise<PantryItem | null> {
  const sets: string[] = [];
  const vals: unknown[] = [];
  let idx = 1;
  for (const [k, v] of Object.entries(updates)) {
    sets.push(`${k} = $${idx++}`);
    vals.push(v);
  }
  if (!sets.length) return null;
  vals.push(id, circleId);
  const { rows } = await query<PantryItem>(
    `UPDATE pantry_items SET ${sets.join(', ')} WHERE id = $${idx} AND circle_id = $${idx + 1} RETURNING *`,
    vals
  );
  return rows[0] || null;
}

export async function deletePantryItem(id: string, circleId: string): Promise<boolean> {
  const { rowCount } = await query(
    'DELETE FROM pantry_items WHERE id = $1 AND circle_id = $2',
    [id, circleId]
  );
  return (rowCount ?? 0) > 0;
}
