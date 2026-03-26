# Multi-Tenant SaaS for Real Estate Promoters

## Architecture

- **Backend**: Express.js + TypeScript + Prisma ORM + PostgreSQL
- **Frontend**: Next.js 14 (App Router) + TypeScript + Tailwind CSS
- **Auth**: JWT (access + refresh tokens)
- **Multi-tenant**: Row-level isolation via `tenantId`

## Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL 15+

### Setup

1. Install dependencies:
```bash
cd backend && npm install
cd ../frontend && npm install
```

2. Configure environment:
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

3. Run database migrations:
```bash
cd backend
npx prisma migrate dev
npx prisma db seed
```

4. Start development:
```bash
# Terminal 1
cd backend && npm run dev

# Terminal 2
cd frontend && npm run dev
```

### Default Super Admin
- Email: `admin@promoteur.com`
- Password: `Admin123!`

## Project Structure

```
├── backend/
│   ├── prisma/          # Database schema & migrations
│   ├── src/
│   │   ├── config/      # App configuration
│   │   ├── middleware/   # Auth, tenant, role guards
│   │   ├── modules/     # Feature modules (auth, tenants, projects, etc.)
│   │   ├── utils/       # Shared utilities
│   │   └── server.ts    # Express entry point
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── app/         # Next.js App Router pages
│   │   ├── components/  # Reusable UI components
│   │   ├── lib/         # API client, auth, utils
│   │   └── types/       # TypeScript interfaces
│   └── package.json
└── package.json
```
