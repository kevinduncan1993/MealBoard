# MealBoard

Collaborative meal planning app — plan meals together, vote on proposals, track groceries.

## Stack

- **Backend**: Node.js + Express + TypeScript, PostgreSQL 16, Redis 7, Socket.io
- **Frontend**: Next.js 14 (App Router), Tailwind CSS, Zustand, React Query, Socket.io client

## Quick Start

### 1. Start infrastructure

```bash
docker-compose up -d
```

Wait for Postgres and Redis to be healthy.

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env   # (already created as .env)
npm run migrate
npm run dev
```

API running at http://localhost:3001

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

App running at http://localhost:3000

## Verification Flow

1. Register two users at http://localhost:3000/register
2. First user creates a circle → copies invite code
3. Second user joins via http://localhost:3000/circles → "Join Circle"
4. First user goes to Calendar → adds a meal slot → proposes a recipe
5. Both users vote on the proposal → watch real-time tally update via Socket.io
6. Confirm the meal → Grocery list auto-generates
7. Check off grocery item → second user sees update in real time

## Project Structure

```
mealboard/
├── docker-compose.yml
├── backend/
│   ├── src/
│   │   ├── config/        database.ts, redis.ts, socket.ts
│   │   ├── middleware/    auth.ts, validate.ts, rateLimiter.ts
│   │   ├── models/        users, circles, recipes, meals, votes, grocery
│   │   ├── routes/        auth, users, circles, recipes, meals, votes, grocery, feed
│   │   ├── services/      voteTally, dietaryConflict, groceryAggregator, achievementEngine
│   │   ├── sockets/       circleHandlers.ts
│   │   └── server.ts
│   └── migrations/
│       └── 001_initial.sql
└── frontend/
    └── src/
        ├── app/
        │   ├── (auth)/login, register
        │   └── (dashboard)/circles, recipes, feed, profile
        ├── components/ui/  button, input, card, badge, label, progress
        ├── hooks/          useSocket, useVoting, useAuth
        ├── lib/            api.ts, socket.ts, utils.ts
        ├── store/          authStore, circleStore, voteStore, groceryStore
        └── types/index.ts
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | /auth/register | Register new user |
| POST | /auth/login | Login |
| POST | /auth/refresh | Refresh JWT |
| GET | /users/me | Get current user |
| PATCH | /users/me/dietary-profile | Update dietary profile |
| GET | /circles | List user's circles |
| POST | /circles | Create circle |
| POST | /circles/join | Join via invite code |
| GET | /circles/:id | Get circle details |
| GET | /recipes | List public recipes |
| POST | /recipes | Create recipe |
| GET | /recipes/suggestions | Filtered by circle restrictions |
| GET | /meals/circles/:id/slots | Get meal slots |
| POST | /meals/slots/:id/propose | Propose recipe |
| POST | /votes | Cast vote |
| GET | /grocery/circles/:id/grocery | Get grocery list |
| PATCH | /grocery/circles/:id/grocery/:itemId | Check item |
| GET/POST/PATCH/DELETE | /grocery/circles/:id/pantry | Pantry CRUD |

## WebSocket Events

| Event | Direction | Description |
|-------|-----------|-------------|
| join_circle | Client → Server | Join a circle room |
| vote_update | Server → Client | Real-time vote tally |
| meal_confirmed | Server → Client | Meal slot confirmed |
| grocery_update | Server → Client | Item checked/unchecked |
| proposal_new | Server → Client | New proposal added |
