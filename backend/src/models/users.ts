import { query } from '../config/database';

export interface User {
  id: string;
  email: string;
  username: string;
  password_hash: string;
  avatar_url: string | null;
  dietary_profile: {
    allergies: string[];
    preferences: string[];
    calorie_goal: number | null;
  };
  cooking_streak: number;
  last_cooked_at: string | null;
  created_at: string;
  updated_at: string;
}

export async function findUserByEmail(email: string): Promise<User | null> {
  const { rows } = await query<User>('SELECT * FROM users WHERE email = $1', [email]);
  return rows[0] || null;
}

export async function findUserById(id: string): Promise<User | null> {
  const { rows } = await query<User>(
    'SELECT id, email, username, avatar_url, dietary_profile, cooking_streak, last_cooked_at, created_at, updated_at FROM users WHERE id = $1',
    [id]
  );
  return rows[0] || null;
}

export async function createUser(
  email: string,
  username: string,
  passwordHash: string
): Promise<User> {
  const { rows } = await query<User>(
    `INSERT INTO users (email, username, password_hash)
     VALUES ($1, $2, $3)
     RETURNING id, email, username, avatar_url, dietary_profile, cooking_streak, last_cooked_at, created_at, updated_at`,
    [email, username, passwordHash]
  );
  return rows[0];
}

export async function updateDietaryProfile(
  userId: string,
  profile: User['dietary_profile']
): Promise<User | null> {
  const { rows } = await query<User>(
    `UPDATE users SET dietary_profile = $1 WHERE id = $2
     RETURNING id, email, username, avatar_url, dietary_profile, cooking_streak, last_cooked_at, created_at, updated_at`,
    [JSON.stringify(profile), userId]
  );
  return rows[0] || null;
}

export async function updateUserAvatar(userId: string, avatarUrl: string): Promise<void> {
  await query('UPDATE users SET avatar_url = $1 WHERE id = $2', [avatarUrl, userId]);
}

export async function updateUserPassword(userId: string, passwordHash: string): Promise<void> {
  await query('UPDATE users SET password_hash = $1 WHERE id = $2', [passwordHash, userId]);
}
