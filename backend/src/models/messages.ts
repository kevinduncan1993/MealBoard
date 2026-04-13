import { query } from '../config/database';

export interface Message {
  id: string;
  sender_id: string;
  recipient_id: string;
  content: string;
  expires_at: string;
  read_at: string | null;
  created_at: string;
  sender_username?: string;
  sender_avatar?: string | null;
}

export interface Conversation {
  user_id: string;
  username: string;
  avatar_url: string | null;
  last_message: string;
  last_message_at: string;
  unread_count: number;
}

export async function sendMessage(senderId: string, recipientId: string, content: string): Promise<Message> {
  const { rows } = await query<Message>(
    `INSERT INTO messages (sender_id, recipient_id, content) VALUES ($1, $2, $3) RETURNING *`,
    [senderId, recipientId, content]
  );
  return rows[0];
}

export async function getConversations(userId: string): Promise<Conversation[]> {
  const { rows } = await query<Conversation>(
    `SELECT
       partner.id as user_id,
       partner.username,
       partner.avatar_url,
       latest.content as last_message,
       latest.created_at as last_message_at,
       (SELECT COUNT(*) FROM messages
        WHERE sender_id = partner.id AND recipient_id = $1
          AND read_at IS NULL AND expires_at > NOW())::int as unread_count
     FROM (
       SELECT DISTINCT CASE WHEN sender_id = $1 THEN recipient_id ELSE sender_id END as partner_id
       FROM messages
       WHERE (sender_id = $1 OR recipient_id = $1) AND expires_at > NOW()
     ) conv
     JOIN users partner ON partner.id = conv.partner_id
     JOIN LATERAL (
       SELECT content, created_at FROM messages
       WHERE ((sender_id = $1 AND recipient_id = partner.id)
           OR (sender_id = partner.id AND recipient_id = $1))
         AND expires_at > NOW()
       ORDER BY created_at DESC LIMIT 1
     ) latest ON true
     ORDER BY latest.created_at DESC`,
    [userId]
  );
  return rows;
}

export async function getMessages(userId: string, partnerId: string): Promise<Message[]> {
  await query(
    `UPDATE messages SET read_at = NOW()
     WHERE sender_id = $2 AND recipient_id = $1 AND read_at IS NULL AND expires_at > NOW()`,
    [userId, partnerId]
  );
  const { rows } = await query<Message>(
    `SELECT m.*, u.username as sender_username, u.avatar_url as sender_avatar
     FROM messages m
     JOIN users u ON u.id = m.sender_id
     WHERE ((m.sender_id = $1 AND m.recipient_id = $2)
         OR (m.sender_id = $2 AND m.recipient_id = $1))
       AND m.expires_at > NOW()
     ORDER BY m.created_at ASC`,
    [userId, partnerId]
  );
  return rows;
}

export async function getAllUsers(currentUserId: string): Promise<Array<{ id: string; username: string; avatar_url: string | null }>> {
  const { rows } = await query<{ id: string; username: string; avatar_url: string | null }>(
    `SELECT id, username, avatar_url FROM users WHERE id != $1 ORDER BY username ASC LIMIT 50`,
    [currentUserId]
  );
  return rows;
}
