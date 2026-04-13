import { Router } from 'express';
import { z } from 'zod';
import path from 'path';
import multer from 'multer';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { findUserById, updateDietaryProfile, updateUserAvatar } from '../models/users';

const avatarStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, 'uploads/'),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `avatar-${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`);
  },
});
const avatarUpload = multer({
  storage: avatarStorage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
    cb(null, allowed.includes(path.extname(file.originalname).toLowerCase()));
  },
});

const router = Router();

router.get('/me', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const user = await findUserById(req.user!.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    return res.json(user);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

const dietarySchema = z.object({
  allergies: z.array(z.string()).default([]),
  preferences: z.array(z.string()).default([]),
  calorie_goal: z.number().positive().nullable().default(null),
});

router.patch('/me/dietary-profile', authMiddleware, validate(dietarySchema), async (req: AuthRequest, res) => {
  try {
    const user = await updateDietaryProfile(req.user!.id, req.body);
    if (!user) return res.status(404).json({ error: 'User not found' });
    return res.json(user);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Upload avatar
router.post('/me/avatar', authMiddleware, avatarUpload.single('avatar'), async (req: AuthRequest, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No image uploaded' });
    const avatarUrl = `/uploads/${req.file.filename}`;
    await updateUserAvatar(req.user!.id, avatarUrl);
    const user = await findUserById(req.user!.id);
    return res.json(user);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
