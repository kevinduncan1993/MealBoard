import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import {
  createPost, getFeedPosts, deletePost, toggleLike,
  getComments, addComment, deleteComment,
} from '../models/posts';
import { getIO } from '../config/socket';

const router = Router();

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, 'uploads/'),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
    cb(null, allowed.includes(path.extname(file.originalname).toLowerCase()));
  },
});

// GET /social/posts
router.get('/posts', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const posts = await getFeedPosts(req.user!.id);
    return res.json(posts);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /social/posts  (multipart/form-data)
router.post('/posts', authMiddleware, upload.single('image'), async (req: AuthRequest, res) => {
  try {
    const { content } = req.body;
    if (!content?.trim()) return res.status(400).json({ error: 'Content required' });
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : undefined;
    const post = await createPost(req.user!.id, content.trim(), imageUrl);
    getIO().emit('post_new', post);
    return res.status(201).json(post);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /social/posts/:id
router.delete('/posts/:id', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const ok = await deletePost(req.params.id, req.user!.id);
    if (!ok) return res.status(404).json({ error: 'Post not found or not authorized' });
    getIO().emit('post_delete', { post_id: req.params.id });
    return res.json({ ok: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /social/posts/:id/like
router.post('/posts/:id/like', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const result = await toggleLike(req.params.id, req.user!.id);
    getIO().emit('post_like', { post_id: req.params.id, ...result });
    return res.json(result);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /social/posts/:id/comments
router.get('/posts/:id/comments', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const comments = await getComments(req.params.id);
    return res.json(comments);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /social/posts/:id/comments
router.post('/posts/:id/comments', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { content } = req.body;
    if (!content?.trim()) return res.status(400).json({ error: 'Content required' });
    const comment = await addComment(req.params.id, req.user!.id, content.trim());
    getIO().emit('post_comment', { post_id: req.params.id, comment });
    return res.status(201).json(comment);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /social/posts/:postId/comments/:commentId
router.delete('/posts/:postId/comments/:commentId', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const ok = await deleteComment(req.params.commentId, req.user!.id);
    if (!ok) return res.status(404).json({ error: 'Comment not found or not authorized' });
    return res.json({ ok: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
