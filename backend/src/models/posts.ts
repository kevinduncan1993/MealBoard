import { query } from '../config/database';

export interface Post {
  id: string;
  user_id: string;
  content: string;
  image_url: string | null;
  like_count: number;
  comment_count: number;
  created_at: string;
  author_username?: string;
  author_avatar?: string | null;
  is_liked?: boolean;
}

export interface PostComment {
  id: string;
  post_id: string;
  user_id: string;
  content: string;
  created_at: string;
  author_username?: string;
  author_avatar?: string | null;
}

export async function createPost(userId: string, content: string, imageUrl?: string): Promise<Post> {
  const { rows } = await query<Post>(
    `WITH inserted AS (
       INSERT INTO posts (user_id, content, image_url) VALUES ($1, $2, $3) RETURNING *
     )
     SELECT i.*, u.username as author_username, u.avatar_url as author_avatar, false as is_liked
     FROM inserted i
     JOIN users u ON u.id = i.user_id`,
    [userId, content, imageUrl || null]
  );
  return rows[0];
}

export async function getFeedPosts(currentUserId: string, limit = 30, offset = 0): Promise<Post[]> {
  const { rows } = await query<Post>(
    `SELECT p.*, u.username as author_username, u.avatar_url as author_avatar,
            EXISTS(SELECT 1 FROM post_likes pl WHERE pl.post_id = p.id AND pl.user_id = $1) as is_liked
     FROM posts p
     JOIN users u ON u.id = p.user_id
     ORDER BY p.created_at DESC
     LIMIT $2 OFFSET $3`,
    [currentUserId, limit, offset]
  );
  return rows;
}

export async function deletePost(postId: string, userId: string): Promise<boolean> {
  const { rowCount } = await query(
    'DELETE FROM posts WHERE id = $1 AND user_id = $2',
    [postId, userId]
  );
  return (rowCount ?? 0) > 0;
}

export async function toggleLike(postId: string, userId: string): Promise<{ liked: boolean; like_count: number }> {
  const { rows: existing } = await query<{ id: string }>(
    'SELECT 1 as id FROM post_likes WHERE post_id = $1 AND user_id = $2',
    [postId, userId]
  );
  let liked: boolean;
  if (existing.length > 0) {
    await query('DELETE FROM post_likes WHERE post_id = $1 AND user_id = $2', [postId, userId]);
    await query('UPDATE posts SET like_count = GREATEST(0, like_count - 1) WHERE id = $1', [postId]);
    liked = false;
  } else {
    await query('INSERT INTO post_likes (post_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [postId, userId]);
    await query('UPDATE posts SET like_count = like_count + 1 WHERE id = $1', [postId]);
    liked = true;
  }
  const { rows } = await query<{ like_count: number }>('SELECT like_count FROM posts WHERE id = $1', [postId]);
  return { liked, like_count: rows[0]?.like_count ?? 0 };
}

export async function getComments(postId: string): Promise<PostComment[]> {
  const { rows } = await query<PostComment>(
    `SELECT pc.*, u.username as author_username, u.avatar_url as author_avatar
     FROM post_comments pc
     JOIN users u ON u.id = pc.user_id
     WHERE pc.post_id = $1
     ORDER BY pc.created_at ASC`,
    [postId]
  );
  return rows;
}

export async function addComment(postId: string, userId: string, content: string): Promise<PostComment> {
  const { rows } = await query<PostComment>(
    `WITH inserted AS (
       INSERT INTO post_comments (post_id, user_id, content) VALUES ($1, $2, $3) RETURNING *
     )
     SELECT i.*, u.username as author_username, u.avatar_url as author_avatar
     FROM inserted i
     JOIN users u ON u.id = i.user_id`,
    [postId, userId, content]
  );
  await query('UPDATE posts SET comment_count = comment_count + 1 WHERE id = $1', [postId]);
  return rows[0];
}

export async function deleteComment(commentId: string, userId: string): Promise<boolean> {
  const { rows } = await query<{ post_id: string }>(
    'DELETE FROM post_comments WHERE id = $1 AND user_id = $2 RETURNING post_id',
    [commentId, userId]
  );
  if (rows.length > 0) {
    await query('UPDATE posts SET comment_count = GREATEST(0, comment_count - 1) WHERE id = $1', [rows[0].post_id]);
    return true;
  }
  return false;
}
