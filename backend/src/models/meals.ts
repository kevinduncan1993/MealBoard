import { query } from '../config/database';

export interface MealSlot {
  id: string;
  circle_id: string;
  date: string;
  meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  confirmed_recipe_id: string | null;
  status: 'open' | 'voting' | 'confirmed';
  voting_deadline: string | null;
  is_leftover: boolean;
  is_recurring: boolean;
  recurrence_rule: string | null;
  created_at: string;
  updated_at: string;
}

export interface Proposal {
  id: string;
  slot_id: string;
  recipe_id: string;
  proposed_by: string;
  created_at: string;
  recipe_title?: string;
  recipe_image_url?: string;
  recipe_dietary_tags?: string[];
}

// Helper to normalize date fields in a slot row
function normalizeSlot(slot: MealSlot): MealSlot {
  return { ...slot, date: String(slot.date).slice(0, 10) };
}

export async function createMealSlot(
  circleId: string,
  date: string,
  mealType: MealSlot['meal_type'],
  votingDeadline?: string
): Promise<MealSlot> {
  const { rows } = await query<MealSlot>(
    `INSERT INTO meal_slots (circle_id, date, meal_type, status, voting_deadline)
     VALUES ($1, $2, $3, 'open', $4) RETURNING *`,
    [circleId, date, mealType, votingDeadline || null]
  );
  return normalizeSlot(rows[0]);
}

export async function getMealSlotById(id: string): Promise<MealSlot | null> {
  const { rows } = await query<MealSlot>('SELECT * FROM meal_slots WHERE id = $1', [id]);
  return rows[0] ? normalizeSlot(rows[0]) : null;
}

export async function getMealSlotsByCircleAndWeek(
  circleId: string,
  weekStart: string,
  weekEnd: string
): Promise<MealSlot[]> {
  const { rows } = await query<MealSlot>(
    `SELECT * FROM meal_slots WHERE circle_id = $1 AND date BETWEEN $2 AND $3 ORDER BY date, meal_type`,
    [circleId, weekStart, weekEnd]
  );
  return rows.map(normalizeSlot);
}

export async function updateMealSlotStatus(
  id: string,
  status: MealSlot['status'],
  confirmedRecipeId?: string
): Promise<MealSlot | null> {
  const { rows } = await query<MealSlot>(
    `UPDATE meal_slots SET status = $1, confirmed_recipe_id = COALESCE($2, confirmed_recipe_id)
     WHERE id = $3 RETURNING *`,
    [status, confirmedRecipeId || null, id]
  );
  return rows[0] ? normalizeSlot(rows[0]) : null;
}

export async function createProposal(
  slotId: string,
  recipeId: string,
  proposedBy: string
): Promise<Proposal> {
  const { rows } = await query<Proposal>(
    `INSERT INTO proposals (slot_id, recipe_id, proposed_by)
     VALUES ($1, $2, $3)
     ON CONFLICT (slot_id, recipe_id) DO UPDATE SET proposed_by = EXCLUDED.proposed_by
     RETURNING *`,
    [slotId, recipeId, proposedBy]
  );
  // Update slot status to voting
  await query(
    `UPDATE meal_slots SET status = 'voting' WHERE id = $1 AND status = 'open'`,
    [slotId]
  );
  return rows[0];
}

export async function getProposalsForSlot(slotId: string): Promise<Proposal[]> {
  const { rows } = await query<Proposal>(
    `SELECT p.*, r.title as recipe_title, r.image_url as recipe_image_url,
            r.dietary_tags as recipe_dietary_tags
     FROM proposals p
     JOIN recipes r ON r.id = p.recipe_id
     WHERE p.slot_id = $1
     ORDER BY p.created_at ASC`,
    [slotId]
  );
  return rows;
}

export async function deleteMealSlot(id: string, circleId: string): Promise<boolean> {
  const { rowCount } = await query(
    'DELETE FROM meal_slots WHERE id = $1 AND circle_id = $2',
    [id, circleId]
  );
  return (rowCount ?? 0) > 0;
}
