# AI APP GENERATOR: AI App Platform

A production-grade, configuration-driven application generator that transforms structured JSON into fully functional, enterprise-ready web applications.

## 🚀 Key Features

- **AI-Powered Architect**: Convert natural language prompts into normalized `AppSpec` configurations.
- **Dynamic Runtime Engine**: A high-fidelity React engine that renders UI components (Dashboards, Lists, Forms) directly from metadata.
- **Real-Time Sync**: Instant synchronization between the JSON editor and the live preview with debounced validation.
- **Enterprise RBAC**: Role-Based Access Control system (Admin, User, Guest) integrated into the runtime.
- **Multi-Language Engine**: Built-in support for English, Spanish, French, and German.
- **Infrastructure Provisioner**: Automated PostgreSQL DDL generation for Supabase/Postgres.
- **Project Exporter**: Dynamic project structure generation for standalone Next.js deployments.
- **CSV Import Pipeline**: Upload and map data directly into the generated application state.

## 🛠️ Technology Stack

- **Core**: Next.js 15 (App Router), TypeScript 5
- **Schema & Validation**: Zod, UUID
- **Styling**: Tailwind CSS (Dynamic Utility Injection)
- **Icons**: Lucide React
- **State Management**: Local Runtime Store with CRUD logic

## 🏗️ Architecture

The AI APP GENERATOR follows a strict **Separation of Concerns**:

1. **Intelligence Layer (`ai-architect.ts`)**: Uses systems thinking to translate ambiguous prompts into valid schemas.
2. **Validator Layer (`validator.ts`)**: A fault-tolerant normalization engine that fixes "messy" or incomplete JSON inputs.
3. **UI Registry (`ComponentRegistry.tsx`)**: An extensible library of premium components mapped to field types.
4. **Dynamic Engine (`DynamicRenderer.tsx`)**: The heart of the platform that orchestrates state, theme, and navigation.

## 📦 How to Run

```bash
# 1. Enter the platform directory
cd platform

# 2. Install dependencies
npm install

# 3. Start the real-time editor
npm run dev
```

## 🔐 Configuration Schema

The platform is driven by a `AppSpec` object:
- `models`: Defines the data structure, fields, and permissions.
- `pages`: Defines the navigation and page types (dashboard, list, form).
- `theme`: Controls primary colors, dark mode, and border radius globally.
- `auth`: Configures login methods and security policies.

---
Built with High Agency for the Hackverse-2.0-Hackathon.
