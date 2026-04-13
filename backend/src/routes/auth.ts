import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { Resend } from 'resend';
import { z } from 'zod';
import { validate } from '../middleware/validate';
import { authLimiter } from '../middleware/rateLimiter';
import { createUser, findUserByEmail, updateUserPassword } from '../models/users';
import { redis } from '../config/redis';

const resend = new Resend(process.env.RESEND_API_KEY);

const router = Router();

const registerSchema = z.object({
  email: z.string().email(),
  username: z.string().min(3).max(30).regex(/^[a-zA-Z0-9_]+$/),
  password: z.string().min(8),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

function signTokens(userId: string, email: string, username: string) {
  const accessToken = jwt.sign(
    { id: userId, email, username },
    process.env.JWT_SECRET!,
    { expiresIn: (process.env.JWT_EXPIRES_IN || '15m') as jwt.SignOptions['expiresIn'] }
  );
  const refreshToken = jwt.sign(
    { id: userId, email, username },
    process.env.JWT_REFRESH_SECRET!,
    { expiresIn: (process.env.JWT_REFRESH_EXPIRES_IN || '7d') as jwt.SignOptions['expiresIn'] }
  );
  return { accessToken, refreshToken };
}

router.post('/register', authLimiter, validate(registerSchema), async (req, res) => {
  try {
    const { email, username, password } = req.body;
    const existing = await findUserByEmail(email);
    if (existing) {
      return res.status(409).json({ error: 'Email already in use' });
    }
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await createUser(email, username, passwordHash);
    const { accessToken, refreshToken } = signTokens(user.id, user.email, user.username);
    await redis.set(`refresh:${user.id}`, refreshToken, 'EX', 7 * 24 * 3600);
    return res.status(201).json({ user, accessToken, refreshToken });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/login', authLimiter, validate(loginSchema), async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await findUserByEmail(email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    const { accessToken, refreshToken } = signTokens(user.id, user.email, user.username);
    await redis.set(`refresh:${user.id}`, refreshToken, 'EX', 7 * 24 * 3600);
    const { password_hash: _, ...safeUser } = user;
    return res.json({ user: safeUser, accessToken, refreshToken });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return res.status(400).json({ error: 'Refresh token required' });
    let payload: { id: string; email: string; username: string };
    try {
      payload = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET!) as typeof payload;
    } catch {
      return res.status(401).json({ error: 'Invalid refresh token' });
    }
    const stored = await redis.get(`refresh:${payload.id}`);
    if (stored !== refreshToken) {
      return res.status(401).json({ error: 'Refresh token revoked' });
    }
    const { accessToken, refreshToken: newRefresh } = signTokens(payload.id, payload.email, payload.username);
    await redis.set(`refresh:${payload.id}`, newRefresh, 'EX', 7 * 24 * 3600);
    return res.json({ accessToken, refreshToken: newRefresh });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/logout', async (req, res) => {
  const { userId } = req.body;
  if (userId) await redis.del(`refresh:${userId}`);
  return res.json({ ok: true });
});

// Forgot password — send reset email
router.post('/forgot-password', authLimiter, async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email required' });

    const user = await findUserByEmail(email);
    // Always respond OK so we don't leak whether an email exists
    if (!user) return res.json({ ok: true });

    const token = crypto.randomBytes(32).toString('hex');
    await redis.set(`reset:${token}`, user.id, 'EX', 3600); // 1 hour

    const resetUrl = `${process.env.APP_URL}/reset-password?token=${token}`;

    await resend.emails.send({
      from: process.env.EMAIL_FROM || 'MealBoard <noreply@mealboard.app>',
      to: user.email,
      subject: 'Reset your MealBoard password',
      html: `
        <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:32px">
          <h1 style="font-size:24px;margin-bottom:8px">🍽️ MealBoard</h1>
          <p style="color:#555">Hi ${user.username},</p>
          <p style="color:#555">We received a request to reset your password. Click the button below to choose a new one. This link expires in 1 hour.</p>
          <a href="${resetUrl}" style="display:inline-block;margin:24px 0;padding:12px 24px;background:#f97316;color:#fff;border-radius:6px;text-decoration:none;font-weight:600">Reset Password</a>
          <p style="color:#999;font-size:12px">If you didn't request this, you can safely ignore this email.</p>
        </div>
      `,
    });

    return res.json({ ok: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Reset password — verify token and set new password
router.post('/reset-password', authLimiter, async (req, res) => {
  try {
    const { token, password } = req.body;
    if (!token || !password || password.length < 8) {
      return res.status(400).json({ error: 'Valid token and password (min 8 chars) required' });
    }

    const userId = await redis.get(`reset:${token}`);
    if (!userId) return res.status(400).json({ error: 'Reset link is invalid or has expired' });

    const hash = await bcrypt.hash(password, 12);
    await updateUserPassword(userId, hash);
    await redis.del(`reset:${token}`);

    return res.json({ ok: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
