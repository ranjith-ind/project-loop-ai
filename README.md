# Project LOOP — AI Customer-Feedback Intelligence Platform

Project LOOP is a corporate-grade full-stack web application designed for SaaS product teams to ingest multi-channel customer feedback, auto-classify sentiment and themes with **Google Gemini AI**, track spike trends, execute retrieval-grounded Q&A (Ask LOOP), and generate Voice-of-Customer (VoC) executive reports.

---

## Key Features

- 🏢 **Multi-Tenant Architecture**: Strict workspace-level data isolation across all database queries.
- 🔐 **Role-Based Access Control (RBAC)**: 3 role tiers (`ADMIN`, `ANALYST`, `VIEWER`) enforced server-side.
- 📥 **Multi-Channel Ingestion**: Single feedback submission, CSV bulk import, and simulated live integration triggers (Zendesk, App Store, Sales Calls).
- 🏷️ **AI1 Auto-Classification (Google Gemini API)**: Auto-tags sentiment (`POS`, `NEU`, `NEG`), sentimentScore (-1.0 to +1.0), theme clusters, feature area, and rationale on ingest.
- 📈 **AI2 Theme Clustering & Spike Trends**: Grouped theme analytics with growth percentages and spike detection badges.
- 🧠 **AI3 Ask LOOP Grounded Q&A (RAG)**: Semantic vector similarity search + Google Gemini AI synthesis grounded strictly in feedback data with explicit verbatim citations.
- 📄 **AI4 Voice-of-Customer (VoC) Executive Reports**: 1-click executive digest generation summarizing top themes, sentiment deltas, verbatim quotes, and recommended product actions. Printable/exportable.

---

## Tech Stack

| Layer | Technology | Purpose |
|-------|------------|---------|
| **Framework** | Next.js 14 (App Router) + TypeScript | Full-stack unified web application |
| **Styling** | Tailwind CSS | Modern dark-mode Project LOOP design system |
| **Database & ORM** | SQLite / PostgreSQL + Prisma ORM | Multi-tenant schema, relations, and type-safe queries |
| **AI Provider** | Google Gemini API (`gemini-1.5-flash`) | Auto-classification, grounded RAG Q&A, VoC synthesis |
| **Data Visualization** | Recharts | Volume trends, sentiment donuts, top themes distribution |
| **Validation** | Zod | Runtime input validation |

---

## Quick Start & Setup

### 1. Clone & Install Dependencies
```bash
cd loop_app
npm install
```

### 2. Configure Environment Variables (`.env`)
Create a `.env` file in the `loop_app` root directory:
```env
DATABASE_URL="file:./dev.db"
GEMINI_API_KEY="your_google_gemini_api_key_here"
NEXTAUTH_SECRET="project-loop-super-secret-key-change-in-prod"
NEXTAUTH_URL="http://localhost:3000"
```
*(Note: A server-side fallback engine is included so the application functions seamlessly even without an active API key.)*

### 3. Database Push & Seed
Run Prisma to create the SQLite database and seed 125+ realistic feedback items across 5 channels, 6 themes, vector embeddings, and 3 demo accounts:
```bash
npx prisma db push
npm run seed
```

### 4. Launch Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Demo Login Credentials

The seeded demo workspace (**Acme SaaS Corp**) comes pre-configured with 3 role accounts:

| Role | Email | Password | Allowed Capabilities |
|------|-------|----------|----------------------|
| **ADMIN** | `admin@loop.app` | `password123` | Full workspace access, invite members, role management, reclassify, generate VoC reports |
| **ANALYST** | `analyst@loop.app` | `password123` | Single & CSV feedback ingestion, triage status updates, generate VoC reports |
| **VIEWER** | `viewer@loop.app` | `password123` | Read-only access to Analytics Dashboard, Feedback Inbox, Trends, and Ask LOOP |

*(Tip: Click the 1-Click Role Switcher buttons on the `/login` page to sign in instantly as any role.)*

---

## Project Structure

```
loop_app/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx       # Login page with 1-click role switcher
│   │   └── signup/page.tsx      # Workspace registration
│   ├── (app)/
│   │   ├── layout.tsx           # App layout with Project LOOP sidebar & orbital graphics
│   │   ├── dashboard/page.tsx   # Recharts analytics & stat cards
│   │   ├── inbox/page.tsx       # Paginated feedback inbox & CSV upload
│   │   ├── trends/page.tsx      # Theme clustering & spike detection
│   │   ├── ask/page.tsx         # Ask LOOP vector-grounded Q&A chat
│   │   ├── reports/page.tsx     # Voice-of-Customer report generator & viewer
│   │   └── settings/page.tsx    # RBAC roles & Gemini API settings
│   ├── api/
│   │   ├── auth/                # Auth APIs (register, login, logout, session)
│   │   ├── feedback/            # Feedback CRUD, CSV import, triage
│   │   ├── themes/              # Theme clustering & spike trends
│   │   ├── insights/ask/        # Grounded Q&A via Gemini AI & vector search
│   │   ├── reports/             # VoC report synthesis
│   │   └── dashboard/stats/     # Recharts analytics data provider
│   ├── layout.tsx
│   └── page.tsx                 # Project LOOP Executive Landing Page
├── lib/
│   ├── db.ts                    # Prisma singleton
│   ├── auth.ts                  # Session & RBAC permission guards
│   ├── ai.ts                    # Google Gemini AI classification & report engine
│   └── search.ts                # Semantic embedding & cosine similarity search
├── prisma/
│   ├── schema.prisma            # Multi-tenant data model
│   └── seed.ts                  # 125+ item realistic dataset seed
├── README.md
└── package.json
```
