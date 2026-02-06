# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

SplitSafe is an on-chain expense sharing application built with Next.js 14 (App Router). Users create groups, add expenses with a voting-based approval system, and settle debts on the Polkadot Paseo Asset Hub blockchain. Amounts are stored as BigInt in Planck (smallest unit, 12 decimals).

## Commands

```bash
npm run dev          # Start dev server on localhost:3000
npm run build        # Production build
npm run start        # Start production server
npm run lint         # ESLint
npx prisma migrate dev   # Run database migrations
npx prisma generate      # Regenerate Prisma client after schema changes
npx prisma studio        # Visual database browser
```

## Environment Setup

```bash
cp .env.local.example .env.local
# Required: DATABASE_URL, JWT_SECRET, PASEO_ASSET_HUB_WSS, NEXT_PUBLIC_APP_URL
```

Database is SQLite (`prisma/dev.db`). After cloning, run `npx prisma migrate dev` to initialize.

## Architecture

### Layered Structure

```
API Routes (src/app/api/)  →  Services (src/services/)  →  Prisma ORM (src/lib/db.ts)
     ↑                              ↑
  Zod validation              Business logic, auth checks
```

- **API routes** handle HTTP, validate input with Zod, catch service errors, return JSON
- **Services** contain all business logic including authorization checks (group membership, creator status)
- **Prisma singleton** in `src/lib/db.ts` — always import from there

### Route Groups

- `(auth)/` — Login/register pages (public)
- `(dashboard)/` — Protected pages with shared layout (Header + Sidebar)

### Authentication

- JWT tokens (7-day expiry) stored in localStorage (`auth_token`) and httpOnly cookies
- `src/lib/auth.ts` — Token creation/verification helpers
- `src/context/AuthContext.tsx` — React context providing `useAuth()` hook with `login`, `register`, `logout`, `refreshUser`, `getToken`
- `src/middleware.ts` — Edge Runtime, only checks token presence for route protection (actual JWT verification happens in API routes using Node.js runtime)
- API routes extract user from token via `verifyToken()` + `getUserById()`

### Blockchain Integration (`src/services/blockchain/`)

- `connection.ts` — Singleton Polkadot API connection to Paseo Asset Hub
- `wallet.ts` — SR25519 keypair generation, AES-256-GCM encrypted storage, password-derived keys via Argon2id
- `transfer.ts` — On-chain token transfers, fee estimation, transaction status checking
- Wallets are auto-created during user registration

### Key Domain Logic

**Expense Voting** (`src/services/expense.service.ts`):
- Expenses start PENDING with a 2-hour approval deadline
- Group members vote APPROVE/REJECT; majority (`floor(members/2) + 1`) triggers immediate decision
- After deadline: auto-approved unless majority rejected
- Auto-approval cron: `GET /api/cron/auto-approve` or `scripts/auto-approve-cron.ts`

**Debt Simplification** (`src/services/debt-simplification.ts`):
- Greedy max-heap algorithm minimizing the number of transfers to settle all group debts
- Calculates net balances per user, then matches largest creditors with largest debtors

**Settlement Flow** (`src/services/settlement.service.ts`):
- Creates settlement record → decrypts wallet with user password → executes on-chain transfer → tracks tx hash and status (PENDING → SUBMITTED → CONFIRMED/FAILED)

### Password & Encryption (`src/lib/crypto.ts`)

- Argon2id for password hashing (memoryCost: 64MB, timeCost: 3, parallelism: 4)
- AES-256-GCM for private key/mnemonic encryption with password-derived keys

### Notifications (`src/services/notification.service.ts`)

- Supports both polling (GET) and Server-Sent Events streaming (`/api/notifications/stream`)
- Types: EXPENSE_ADDED, EXPENSE_APPROVED, EXPENSE_REJECTED, VOTE_RECEIVED, SETTLEMENT_*, GROUP_INVITATION, MEMBER_JOINED

### UI Components

Custom component library in `src/components/ui/` (Button, Card, Badge, Modal, Input, Select, Spinner, Toast). Not using shadcn/ui — these are hand-built with Tailwind.

### Color Palette

Primary: `#25155F` (deep purple), Success: `#39B599`, Warning: `#D69935`, Background: `#FBFBFB`. Defined in `tailwind.config.ts`.

## Database Schema

Key models in `prisma/schema.prisma`: User, Wallet (1:1 with User), Group, GroupMember (unique groupId+userId), Expense (BigInt amounts, status enum), ExpenseSplit, ExpenseVote (unique expenseId+userId), Settlement (tx tracking), Notification. Cascade deletes on Group removal.

## API Route Patterns

All API routes follow this pattern:
```typescript
export async function POST(req: NextRequest) {
  try {
    const token = req.headers.get('authorization')?.replace('Bearer ', '')
      || req.cookies.get('auth_token')?.value;
    const payload = verifyToken(token);
    const user = await getUserById(payload.userId);
    // Zod validation on req.json()
    // Service call
    return NextResponse.json({ ... });
  } catch (error) {
    return NextResponse.json({ error: '...' }, { status: ... });
  }
}
```

Dynamic routes use the second parameter: `{ params }: { params: { id: string } }`.
