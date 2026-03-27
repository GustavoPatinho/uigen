# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What This Project Is

**UIGen** is an AI-powered React component generator. Users describe components in natural language, Claude AI generates the code in real-time via streaming, and a sandboxed iframe previews the result immediately. Projects and chat history are persisted per authenticated user.

## Commands

```bash
npm run setup        # First-time setup: install deps, generate Prisma client, run migrations
npm run dev          # Start dev server (Next.js + Turbopack, NODE_OPTIONS polyfill required)
npm run build        # Production build
npm run lint         # ESLint
npm run test         # Vitest test suite
npm run db:reset     # Force reset SQLite database
```

**Running a single test:**
```bash
npx vitest run src/components/chat/__tests__/ChatInterface.test.tsx
```

## Architecture

### Three-Panel UI

The main workspace (`/src/app/[projectId]/`) renders a resizable three-panel layout:
1. **Left (35%)** — Chat interface (`/src/components/chat/`) — user describes components, streams AI responses
2. **Right-top (65%)** — Live preview iframe (`/src/components/preview/PreviewFrame.tsx`) — Babel transforms JSX in-browser, uses an import map pointing to esm.sh CDN
3. **Right-bottom** — Code editor (`/src/components/editor/`) — Monaco editor + file tree over a virtual file system

### Virtual File System

All "files" live in memory (`/src/lib/file-system.ts`). Nothing is written to disk during generation. The entire FS state is JSON-serialized into the `Project.data` Prisma column on save. The AI operates on this FS via two tool definitions:
- `str_replace_editor` (`/src/lib/tools/str-replace.ts`) — create/edit/delete file contents
- `file_manager` (`/src/lib/tools/file-manager.ts`) — rename/delete files

### AI Generation Flow

1. `POST /api/chat` receives the user's message and current file system state
2. `streamText` (Vercel AI SDK) calls Claude with the system prompt from `/src/lib/prompts/generation.tsx`
3. Claude calls tools to write files into the virtual FS
4. The client receives the stream, updates `FileSystemContext` and `ChatContext`
5. `PreviewFrame` re-renders the updated `/App.jsx` via Babel

### State Management

Two React Contexts are the source of truth:
- `FileSystemContext` (`/src/lib/contexts/FileSystemContext.tsx`) — virtual FS state, selected file, dirty tracking
- `ChatContext` (`/src/lib/contexts/ChatContext.tsx`) — chat messages, streaming state, AI interaction

### Auth & Persistence

- JWT stored in HTTP-only cookies (`/src/lib/auth.ts`) using `jose`; passwords hashed with bcrypt
- Middleware (`/src/middleware.ts`) protects `/api/projects/*`, `/api/filesystem/*`, and `/:projectId`
- Anonymous users can generate components; data is not persisted (tracked in localStorage via `anon-work-tracker.ts`)
- Server actions in `/src/actions/` handle all auth and project CRUD

### Database

Prisma + SQLite (`prisma/dev.db`). Two models:
- `User` — email/password, owns many Projects
- `Project` — stores `messages` (JSON) and `data` (JSON-serialized virtual FS)

Prisma client is generated to `/src/generated/prisma/`.

## Environment Variables

```
ANTHROPIC_API_KEY=   # Optional. If absent, MockLanguageModel is used (returns canned components)
JWT_SECRET=          # Optional. Defaults to "development-secret-key" — set in production
```

## Key Conventions

- All `src/` imports use the `@/` path alias (e.g., `import { useFileSystem } from "@/lib/contexts/FileSystemContext"`)
- The AI system prompt (`/src/lib/prompts/generation.tsx`) requires Claude to always create `/App.jsx` as the entry point and use Tailwind CSS for all styling
- Test files live in `__tests__/` directories alongside source files
- Server actions use `"use server"` directive and live in `/src/actions/`
- The `node-compat.cjs` polyfill is required at startup — do not remove the `NODE_OPTIONS` prefix from the `dev` script
- Use comments sparingly — only comment complex or non-obvious code
