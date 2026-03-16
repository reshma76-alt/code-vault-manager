# Code Vault Manager

## Overview

A professional developer tool for managing code snippets, similar to Snipit.io / GitHub Gists. Built as a full-stack web application with React + Vite frontend and Express backend.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React 18 + Vite, Tailwind CSS, shadcn/ui, Chart.js, react-chartjs-2, framer-motion, react-syntax-highlighter
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)

## Features

- Dashboard with Chart.js charts (language usage doughnut, snippets per collection bar, 7-day activity line)
- Snippet cards with copy/edit/delete/download/duplicate/favorite actions
- Advanced search & filters (by title, language, tag, collection, sort)
- Dark/Light mode theme toggle
- Toast notifications, confirmation dialogs, tooltip icons
- File upload with language auto-detection
- Version history with restore capability
- Shareable snippet links (read-only view)
- Export all snippets as JSON / Import from JSON
- Responsive design

## Structure

```text
artifacts/
  api-server/        # Express API server
    src/routes/
      snippets.ts    # All snippet CRUD + versions + share + favorites
      collections.ts # Collections CRUD
      tags.ts        # Tags CRUD
      shared.ts      # Read-only shared snippet view
  code-vault/        # React + Vite frontend
    src/
      components/
        dashboard/   # DashboardCharts.tsx
        layout/      # Sidebar.tsx, Header.tsx
        snippets/    # SnippetCard.tsx, SnippetEditorModal.tsx
      pages/         # Dashboard.tsx, AllSnippets.tsx, SharedSnippet.tsx
      store/         # app-store.tsx (global state)
lib/
  api-spec/          # OpenAPI spec (openapi.yaml) + Orval config
  api-client-react/  # Generated React Query hooks
  api-zod/           # Generated Zod schemas
  db/                # Drizzle ORM schema + DB connection
    src/schema/
      snippets.ts
      collections.ts
      tags.ts
      snippet_tags.ts
      snippet_versions.ts
```

## Database Tables

- `snippets` — code snippets with title, description, code, language, collection_id, is_favorite, share_token
- `collections` — named collections with color
- `tags` — unique tags
- `snippet_tags` — many-to-many join between snippets and tags
- `snippet_versions` — version history saved before each edit

## API Endpoints

- `GET/POST /api/snippets` — list (with filters) / create
- `GET/PUT/DELETE /api/snippets/:id` — get / update / delete
- `POST /api/snippets/:id/duplicate` — duplicate snippet
- `POST /api/snippets/:id/favorite` — toggle favorite
- `GET /api/snippets/:id/share` — get/generate share link
- `GET /api/snippets/:id/versions` — version history
- `POST /api/snippets/:id/versions/:versionId/restore` — restore version
- `GET /api/snippets/stats` — dashboard statistics
- `GET /api/snippets/export` — export as JSON
- `POST /api/snippets/import` — import from JSON
- `GET /api/shared/:token` — read-only shared snippet view
- `GET/POST /api/collections` — list / create
- `PUT/DELETE /api/collections/:id` — update / delete
- `GET/POST /api/tags` — list / create

## Development

```bash
# Start all services
pnpm --filter @workspace/api-server run dev  # API server
pnpm --filter @workspace/code-vault run dev  # Frontend

# Database
pnpm --filter @workspace/db run push   # Apply schema

# Code generation
pnpm --filter @workspace/api-spec run codegen
```
