import 'dotenv/config';
import express from 'express';
import http from 'http';
import cors from 'cors';
import path from 'path';
import { initSocket } from './config/socket';
import { generalLimiter } from './middleware/rateLimiter';
import { registerCircleHandlers } from './sockets/circleHandlers';

// Routes
import authRoutes from './routes/auth';
import userRoutes from './routes/users';
import circleRoutes from './routes/circles';
import recipeRoutes from './routes/recipes';
import mealRoutes from './routes/meals';
import voteRoutes from './routes/votes';
import groceryRoutes from './routes/grocery';
import feedRoutes from './routes/feed';
import socialRoutes from './routes/social';
import messageRoutes from './routes/messages';
import billingRoutes from './routes/billing';

const app = express();
const httpServer = http.createServer(app);

// Socket.io
const io = initSocket(httpServer);
registerCircleHandlers(io);

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}));
// Stripe webhook needs raw body — must be registered before express.json()
app.use('/billing/webhook', express.raw({ type: 'application/json' }));

app.use(express.json({ limit: '10mb' }));
app.use(generalLimiter);
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Routes
app.use('/auth', authRoutes);
app.use('/users', userRoutes);
app.use('/circles', circleRoutes);
app.use('/recipes', recipeRoutes);
app.use('/meals', mealRoutes);
app.use('/votes', voteRoutes);
app.use('/grocery', groceryRoutes);
app.use('/feed', feedRoutes);
app.use('/social', socialRoutes);
app.use('/messages', messageRoutes);
app.use('/billing', billingRoutes);

// Error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

const PORT = process.env.PORT || 3001;
httpServer.listen(PORT, () => {
  console.log(`MealBoard API running on http://localhost:${PORT}`);
});

export default app;
