import { query } from '../config/database';

export interface Circle {
  id: string;
  name: string;
  description: string | null;
  invite_code: string;
  owner_id: string;
  weekly_budget: string | null;
  settings: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface CircleMember {
  circle_id: string;
  user_id: string;
  role: 'owner' | 'admin' | 'member';
  joined_at: string;
  username?: string;
  email?: string;
  avatar_url?: string;
  dietary_profile?: Record<string, unknown>;
}

function generateInviteCode(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

export async function createCircle(
  name: string,
  description: string | null,
  ownerId: string,
  weeklyBudget?: number
): Promise<Circle> {
  const inviteCode = generateInviteCode();
  const { rows } = await query<Circle>(
    `INSERT INTO circles (name, description, invite_code, owner_id, weekly_budget)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [name, description, inviteCode, ownerId, weeklyBudget || null]
  );
  // Add owner as member
  await query(
    `INSERT INTO circle_members (circle_id, user_id, role) VALUES ($1, $2, 'owner')`,
    [rows[0].id, ownerId]
  );
  return rows[0];
}

export async function getCircleById(id: string): Promise<Circle | null> {
  const { rows } = await query<Circle>('SELECT * FROM circles WHERE id = $1', [id]);
  return rows[0] || null;
}

export async function getCircleByInviteCode(code: string): Promise<Circle | null> {
  const { rows } = await query<Circle>('SELECT * FROM circles WHERE invite_code = $1', [code]);
  return rows[0] || null;
}

export async function getUserCircles(userId: string): Promise<Circle[]> {
  const { rows } = await query<Circle>(
    `SELECT c.* FROM circles c
     JOIN circle_members cm ON cm.circle_id = c.id
     WHERE cm.user_id = $1
     ORDER BY c.created_at DESC`,
    [userId]
  );
  return rows;
}

export async function getCircleMembers(circleId: string): Promise<CircleMember[]> {
  const { rows } = await query<CircleMember>(
    `SELECT cm.circle_id, cm.user_id, cm.role, cm.joined_at,
            u.username, u.email, u.avatar_url, u.dietary_profile
     FROM circle_members cm
     JOIN users u ON u.id = cm.user_id
     WHERE cm.circle_id = $1
     ORDER BY cm.joined_at ASC`,
    [circleId]
  );
  return rows;
}

export async function isMember(circleId: string, userId: string): Promise<boolean> {
  const { rows } = await query(
    'SELECT 1 FROM circle_members WHERE circle_id = $1 AND user_id = $2',
    [circleId, userId]
  );
  return rows.length > 0;
}

export async function addMember(circleId: string, userId: string): Promise<void> {
  await query(
    `INSERT INTO circle_members (circle_id, user_id, role)
     VALUES ($1, $2, 'member') ON CONFLICT DO NOTHING`,
    [circleId, userId]
  );
}

export async function updateCircle(
  id: string,
  updates: Partial<Pick<Circle, 'name' | 'description' | 'weekly_budget'>>
): Promise<Circle | null> {
  const sets: string[] = [];
  const vals: unknown[] = [];
  let idx = 1;
  if (updates.name !== undefined) { sets.push(`name = $${idx++}`); vals.push(updates.name); }
  if (updates.description !== undefined) { sets.push(`description = $${idx++}`); vals.push(updates.description); }
  if (updates.weekly_budget !== undefined) { sets.push(`weekly_budget = $${idx++}`); vals.push(updates.weekly_budget); }
  if (!sets.length) return null;
  vals.push(id);
  const { rows } = await query<Circle>(
    `UPDATE circles SET ${sets.join(', ')} WHERE id = $${idx} RETURNING *`,
    vals
  );
  return rows[0] || null;
}

export async function deleteCircle(id: string): Promise<void> {
  await query('DELETE FROM circles WHERE id = $1', [id]);
}

export async function regenerateInviteCode(circleId: string): Promise<string> {
  const newCode = generateInviteCode();
  await query('UPDATE circles SET invite_code = $1 WHERE id = $2', [newCode, circleId]);
  return newCode;
}
