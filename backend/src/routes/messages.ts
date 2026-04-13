import { Router } from 'express';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { sendMessage, getConversations, getMessages, getAllUsers } from '../models/messages';
import { getIO } from '../config/socket';

const router = Router();

// GET /messages/users — all users to start a DM
router.get('/users', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const users = await getAllUsers(req.user!.id);
    return res.json(users);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /messages/conversations
router.get('/conversations', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const convs = await getConversations(req.user!.id);
    return res.json(convs);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /messages/:userId
router.get('/:userId', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const msgs = await getMessages(req.user!.id, req.params.userId);
    return res.json(msgs);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /messages/:userId
router.post('/:userId', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { content } = req.body;
    if (!content?.trim()) return res.status(400).json({ error: 'Content required' });
    const message = await sendMessage(req.user!.id, req.params.userId, content.trim());
    // Push to recipient's personal room
    getIO().to(`user:${req.params.userId}`).emit('dm_receive', message);
    return res.status(201).json(message);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
