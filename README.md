# 🏢 Immo360Pro

> **The all-in-one platform for real estate promoters to manage projects, sales, and finances in real-time.**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Available-success?style=for-the-badge)](https://app.immo360pro.com/login)
[![Next.js](https://img.shields.io/badge/Next.js-14-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-336791?style=for-the-badge&logo=postgresql)](https://www.postgresql.org/)

---

## 🎯 Overview

**Immo360Pro** is a production-ready **Multi-Tenant SaaS** ERP system designed specifically for real estate promoters in Morocco and beyond. It centralizes project management, property tracking, sales operations, and financial monitoring into a single, intuitive platform.

Built from scratch as a complete end-to-end solution, the platform features role-based access control, real-time KPI dashboards, and a fully isolated multi-tenant architecture.

---

## 🚀 Live Demo

**🔗 [https://app.immo360pro.com/login](https://app.immo360pro.com/login)**

Test the platform with these credentials:

| Field | Value |
|-------|-------|
| **Email** | `ibouhlal963+demo@gmail.com` |
| **Password** | `Demo@1234` |
| **Role** | Tenant Admin (full access) |

---

## ✨ Key Features

### 📊 Real-Time KPI Dashboard
- **Total Sales** tracking in MAD currency
- **Total Expenses** monitoring per project
- **Gross Profit** automatic calculation
- **Available Apartments** counter with sold/reserved status

### 🏗️ Multi-Project Management
- Create and manage unlimited real estate projects
- Track project status: `In Progress`, `Completed`, `Cancelled`
- Mixed project types (apartments + commercial)
- Team assignment per project

### 🏠 Property Management
- Full inventory of apartments and commercial spaces
- Filter by project, status, surface area, and price
- Track property status: `Available`, `Reserved`, `Sold`
- Floor-level organization with surface (m²) and pricing

### 👥 Client & Sales Pipeline
- Complete client database with CIN, phone, and sales history
- Sales & reservations management
- Status tracking for every transaction
- Search and filter capabilities

### 💰 Financial Operations
- Expense tracking per project
- Supplier management
- Automated financial reporting
- Profit/loss visualization

### 🔐 Multi-Role Access Control
| Role | Permissions |
|------|-------------|
| **Super Admin** | Manage all tenants and global settings |
| **Tenant Admin** | Full access to organization data |
| **Commercial** | Sales, clients, and reservations |
| **Finance** | Expenses, suppliers, and financial reports |

### 🏢 Multi-Tenant Architecture
- Complete data isolation between organizations
- Row-level security via `tenantId`
- Scalable for SaaS deployment

---

## 🛠️ Tech Stack

### Frontend
- **Next.js 14** — App Router with Server Components
- **TypeScript** — Full type safety
- **Tailwind CSS** — Modern, responsive design
- **React Hooks** — State management and side effects

### Backend
- **Node.js + Express.js** — RESTful API server
- **TypeScript** — Type-safe backend logic
- **Prisma ORM** — Type-safe database queries
- **PostgreSQL** — Production-grade relational database

### Authentication & Security
- **JWT** (Access + Refresh tokens)
- **bcrypt** — Password hashing
- **Role-based middleware guards**
- **Tenant isolation middleware**

### DevOps
- **Vercel** — Frontend deployment
- **Railway / Render** — Backend hosting
- **PostgreSQL** — Managed database

---

## 📸 Screenshots

### 🔐 Login Page
Modern, branded authentication with multi-language support.

### 📊 Dashboard
Real-time KPIs: Sales, Expenses, Gross Profit, Available Apartments.

### 🏗️ Projects
Manage multiple real estate projects with detailed status tracking.

### 🏠 Properties (Biens)
Complete inventory with filters by project and status.

### 👥 Clients
Full client database with sales history.

### 💰 Sales & Expenses
Track every transaction and operational cost.

### 👤 Users Management
Multi-role access control with team management.

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** 18+ 
- **PostgreSQL** 15+
- **npm** or **yarn**

### Installation

#### 1. Clone the repository
```bash
git clone https://github.com/Ismail25Bouhlal/immo360pro.git
cd immo360pro
```

#### 2. Install dependencies
```bash
# Backend
cd backend && npm install

# Frontend
cd ../frontend && npm install
```

#### 3. Configure environment variables
```bash
# Backend
cp backend/.env.example backend/.env

# Frontend  
cp frontend/.env.example frontend/.env.local
```

Edit the `.env` files with your database URL and JWT secrets.

#### 4. Run database migrations
```bash
cd backend
npx prisma migrate dev
npx prisma db seed
```

#### 5. Start development servers
```bash
# Terminal 1 — Backend (http://localhost:4000)
cd backend && npm run dev

# Terminal 2 — Frontend (http://localhost:3000)
cd frontend && npm run dev
```

### Default Super Admin Credentials
- **Email:** `admin@promoteur.com`
- **Password:** `Admin123!`

---

## 📁 Project Structure

```
immo360pro/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma       # Database schema
│   │   ├── migrations/         # Version-controlled migrations
│   │   └── seed.ts             # Initial data seeding
│   ├── src/
│   │   ├── config/             # App configuration
│   │   ├── middleware/         # Auth, tenant, role guards
│   │   ├── modules/            # Feature modules
│   │   │   ├── auth/           # JWT authentication
│   │   │   ├── tenants/        # Multi-tenant management
│   │   │   ├── projects/       # Project CRUD
│   │   │   ├── properties/     # Apartments/commercial spaces
│   │   │   ├── clients/        # Client database
│   │   │   ├── sales/          # Sales & reservations
│   │   │   ├── expenses/       # Financial tracking
│   │   │   └── users/          # User management
│   │   ├── utils/              # Shared utilities
│   │   └── server.ts           # Express entry point
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── app/                # Next.js App Router pages
│   │   │   ├── login/          # Authentication
│   │   │   ├── dashboard/      # KPI overview
│   │   │   ├── projects/       # Project management
│   │   │   ├── properties/     # Properties (Biens)
│   │   │   ├── clients/        # Client database
│   │   │   ├── sales/          # Sales pipeline
│   │   │   ├── expenses/       # Financial operations
│   │   │   └── users/          # Team management
│   │   ├── components/         # Reusable UI components
│   │   ├── lib/                # API client, auth helpers
│   │   └── types/              # TypeScript interfaces
│   └── package.json
│
└── README.md
```

---

## 🌟 Why Immo360Pro?

### ✅ Production-Ready
This isn't a tutorial project. Immo360Pro is **live, deployed, and tested** with real demo data you can interact with right now.

### ✅ Enterprise Architecture
- Multi-tenant SaaS design
- Type-safe end-to-end (TypeScript + Prisma)
- Modular code structure for maintainability
- Proper authentication and authorization

### ✅ Real-World Use Case
Built specifically for the Moroccan real estate market, with support for:
- MAD currency
- French + Arabic UI considerations
- Local business logic (project types, apartment management)

### ✅ Modern Tech Stack
Uses 2025-level technologies (Next.js 14 App Router, Prisma, TypeScript) that match what production SaaS companies use.

---

## 👨‍💻 Author

**Ismail Bouhlal**  
Full-Stack Developer | 1337 Coding School Graduate

- 🌐 **Portfolio:** [ismail-portfolio-inky.vercel.app](https://ismail-portfolio-inky.vercel.app)
- 💼 **LinkedIn:** [linkedin.com/in/ismail-bouhlal-3b9a23175](https://www.linkedin.com/in/ismail-bouhlal-3b9a23175)
- 📧 **Email:** ibouhlal963@gmail.com
- 📱 **Phone:** +212 708-161845

---

## 📜 License

This project is private and proprietary. All rights reserved © 2026 Immo360Pro SaaS.

---

## 🎯 Looking for Opportunities

I'm currently **open to opportunities** as a Full-Stack Developer:
- 🏢 Mid-level positions in Morocco (Casablanca, Rabat, Fès)
- 🌍 Remote roles with European/global teams
- 🇩🇪 Ausbildung programs in Germany (B2 German certified)

**Available immediately.** Open to relocation.

📩 Reach out: ibouhlal963@gmail.com

---

⭐ **If you found this project interesting, consider starring the repository!**
