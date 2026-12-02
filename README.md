# 🚀 Project LOOP — AI Customer Feedback Intelligence Platform

Project LOOP is an enterprise-grade AI-powered Customer Feedback Intelligence platform built for SaaS organizations to centralize, analyze, and act on customer feedback from multiple channels. The platform leverages Artificial Intelligence to automatically classify customer sentiment, identify recurring themes, perform semantic search, answer natural language questions over customer feedback, and generate executive-ready Voice of Customer (VoC) reports.

Designed using a modern multi-tenant architecture, Project LOOP enables organizations to securely manage workspace-specific feedback while providing role-based collaboration for administrators, analysts, and business stakeholders.
<div align="center">

# 🚀 PROJECT LOOP
### AI-Powered Customer Feedback Intelligence Platform

Turn customer feedback into actionable business insights.

[🌐 Live Demo](https://project-loop-ai-7kwh-nnlqr0iw5-genesis-x.vercel.app/) • [📂 GitHub Repository](https://github.com/ranjith-ind/project-loop-ai)

</div>

---
---



# ✨ Key Features

## 🤖 AI-Powered Feedback Classification
- Automatic sentiment analysis (Positive, Neutral, Negative)
- AI-generated confidence scores
- Automatic feature area detection
- AI rationale generation
- Intelligent theme extraction using Google Gemini AI

---
## 🏗️ System Architecture

```mermaid
flowchart TD
    A[Customer Feedback Sources] --> B[CSV Upload]
    B --> C[Next.js Application]
    C --> D[Authentication & Validation]
    D --> E[Feedback Processing]
    E --> F[Sentiment Analysis]
    E --> G[Feature Detection]
    E --> H[Gemini AI Theme Extraction]
    F --> I[Database]
    G --> I
    H --> I
    I --> J[Analytics Dashboard]
    I --> K[Semantic Search & RAG]
    K --> L[AI Feedback Assistant]
    I --> M[Voice of Customer Reports]
```
## 🧪 Sample AI Evaluation

Project LOOP is designed to analyze customer
feedback across different sentiment categories.

| Test Case | Expected Sentiment | Theme |
|---|---|---|
| Positive feedback | Positive | Customer Support |
| App crash complaint | Negative | Stability |
| Dark mode request | Neutral | Feature Request |
| Good UI, slow app | Mixed | UI & Performance |

*Note: These are illustrative test cases, not measured
model performance results.*

## 💬 Ask LOOP (Grounded AI Assistant)

Enterprise Retrieval-Augmented Generation (RAG) chatbot capable of answering business questions using only workspace feedback.

Features include:

- Semantic vector search
- Grounded AI responses
- Citation-based answers
- Similarity scoring
- Confidence indicators
- Workspace isolation
- Regeneration support

Example Questions

- What are customers complaining about?
- Which feature receives the most praise?
- Summarize customer feedback.
- What improvements are customers requesting?

---

## 📊 Analytics Dashboard

Interactive business intelligence dashboard providing:

- Customer sentiment distribution
- Feedback trends
- KPI cards
- Channel analytics
- Country analytics
- Feature area distribution
- Theme analytics
- Time-based insights

---

## 🏷 Theme Intelligence

Automatically groups customer feedback into meaningful themes.

Includes

- AI Theme Detection
- Trend Analysis
- Spike Detection
- Growth Percentage
- Theme Summary
- Theme Drill-down

---

## 📄 Voice of Customer (VoC) Reports

Generate executive-ready reports using AI.

Includes

- Executive Summary
- Key Findings
- Business Risks
- Business Opportunities
- Customer Pain Points
- Positive Highlights
- Product Opportunities
- AI Recommendations
- Trend Analysis
- Report Regeneration
- Report History
- Report Duplication

Export Options

- PDF
- CSV
- JSON
- Print View

---

## 📥 Enterprise Feedback Import

Supports

- Manual Feedback Entry
- CSV Upload
- Intelligent Header Detection
- RFC4180 CSV Parsing
- UTF-8 BOM Support
- Quoted CSV Fields
- Alias Mapping
- Duplicate Detection
- Bulk Import (500 rows)
- Failed Row Reporting

Compatible with datasets from

- Kaggle
- Amazon Reviews
- Google Play Reviews
- App Store Reviews
- Twitter
- Yelp
- IMDB
- Zendesk
- Custom Enterprise Datasets

---

## 🔐 Authentication & Security

- JWT Authentication
- Secure Password Hashing
- Session Management
- Workspace Isolation
- Audit Logging
- Protected API Routes

---

## 👥 Role-Based Access Control (RBAC)

### ADMIN

- Complete Workspace Access
- User Management
- Invite Members
- Generate Reports
- Reclassify Feedback
- Settings Management
- Audit Logs

### ANALYST

- Feedback Management
- CSV Import
- Report Generation
- Theme Analysis
- Analytics
- Ask LOOP

### VIEWER

- Read-only Dashboard
- Reports
- Ask LOOP
- Analytics

---

# 🏗 Architecture

Project LOOP follows a modern enterprise architecture.

- Multi-Tenant SaaS
- REST API
- Prisma ORM
- Google Gemini AI
- Retrieval-Augmented Generation (RAG)
- Vector Embeddings
- Workspace Isolation
- Modular Components
- Type-safe APIs

---

# 🛠 Technology Stack

| Layer | Technology |
|---------|------------|
| Frontend | Next.js 14 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS |
| Database | SQLite (Development) / PostgreSQL (Production) |
| ORM | Prisma |
| AI | Google Gemini 1.5 Flash |
| Charts | Recharts |
| Validation | Zod |
| Authentication | JWT |
| Deployment | Vercel |

---

# 📁 Project Structure

```
loop_app/
│
├── app/
│   ├── (app)
│   ├── (auth)
│   ├── api
│   ├── layout.tsx
│   └── page.tsx
│
├── components/
│
├── lib/
│
├── prisma/
│
├── public/
│
├── middleware.ts
├── package.json
├── tsconfig.json
├── next.config.js
└── README.md
```

---

# ⚙ Environment Variables

Create a `.env` file.

```env
DATABASE_URL=

GEMINI_API_KEY=

NEXTAUTH_SECRET=

NEXTAUTH_URL=
```

---

# 🚀 Installation

Clone the repository

```bash
git clone https://github.com/ranjith-ind/project-loop-ai.git
```

Install dependencies

```bash
npm install
```

Generate Prisma Client

```bash
npx prisma generate
```

Create Database

```bash
npx prisma db push
```

Seed Demo Data

```bash
npm run seed
```

Run Development Server

```bash
npm run dev
```

Open

```
http://localhost:3000
```

---

# 👤 Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| ADMIN | admin@loop.app | password123 |
| ANALYST | analyst@loop.app | password123 |
| VIEWER | viewer@loop.app | password123 |

---

# 📸 Application Modules

- Authentication
- Dashboard
- Inbox
- Analytics
- Themes
- Ask LOOP
- Reports
- Users
- Settings
- Audit Logs

---

# 📈 Performance Optimizations

- Intelligent Caching
- Lazy Loading
- Skeleton Loading
- Optimized Queries
- Pagination
- No N+1 Queries
- Bundle Optimization
- Image Optimization

---

# ♿ Accessibility

- Keyboard Navigation
- ARIA Labels
- Focus Management
- Responsive Design
- SEO Metadata
- robots.txt
- sitemap.xml
- Open Graph Support

---

# 🔒 Security Features

- Multi-Tenant Workspace Isolation
- Role-Based Authorization
- Protected APIs
- Audit Logging
- Secure Sessions
- Input Validation
- Workspace-Level Data Isolation

---

# ✅ Build Verification

Production Build

```bash
npm run build
```

Type Safety

```bash
npx tsc --noEmit
```

Both commands complete successfully without errors.

---

# 🚀 Production Ready

✔ Enterprise SaaS Architecture

✔ Multi-Tenant Design

✔ AI-Powered Customer Intelligence

✔ Retrieval-Augmented Generation (RAG)

✔ Voice of Customer Reporting

✔ Grounded AI Responses

✔ Workspace Isolation

✔ Audit Logging

✔ Role-Based Access Control

✔ Production Deployment

✔ Responsive UI

✔ Performance Optimized

✔ Accessibility Compliant

---

# 👨‍💻 Developer

**Ranjith Kumar**

Artificial Intelligence & Machine Learning Student

Built with ❤️ using Next.js, Prisma, TypeScript, Google Gemini AI, and modern SaaS architecture.
