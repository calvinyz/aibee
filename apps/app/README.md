# app

Next.js 15 application. Student and teacher interfaces, Blockly workspace, live Jupyter execution, and AI chat — all in one.

## Stack

- **Next.js 15** (App Router, Turbopack), React 19, TypeScript, Tailwind CSS
- **Blockly** with a custom Python/ML block library
- **NextAuth.js** — credentials + OAuth
- **Drizzle ORM** + Neon PostgreSQL (serverless)
- **Redis** (ioredis)
- **Anthropic SDK / Vercel AI SDK** — streaming chat
- **Jupyter kernel API** — REST + WebSocket for live execution

## Structure

```
app/                    Pages + API routes (App Router)
  workspace/            Block editor, chat panel, execution runner
  learn/                Student dashboard
  teach/                Teacher dashboard
  tutorials/            Tutorial browser
  community/            Community projects
components/             UI components by feature area
lib/
  blockly/              Block definitions and workspace logic
  jupyter/              Kernel client, WebSocket layer, filesystem
  db/                   Schema (Drizzle) + query operations
  auth/                 NextAuth configuration
  cache/                Redis caching layer
```

## Setup

```bash
npm install
cp .env.example .env.local
npm run db:push
npm run dev
```
