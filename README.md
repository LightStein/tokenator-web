# Tokenator Web Client

Browser-based chat UI for [Tokenator](../../README.md) -- a distributed LLM inference platform where users share idle GPU/CPU compute to earn credits, then spend credits to run large models. Think ChatGPT, but powered by a peer-to-peer network of shared GPUs.

## Tech Stack

- **React 19** with TypeScript
- **Vite 6** (dev server + build)
- **Tailwind CSS v4** (via `@tailwindcss/vite`)
- **React Router 7** (client-side routing)
- **react-markdown** + remark-gfm + rehype-highlight (message rendering)
- **SSE** (Server-Sent Events) for token streaming and real-time credit updates

## Quick Start

```bash
npm install
npm run dev
```

The dev server starts at `http://localhost:5173` and proxies `/v1` requests to the Coordinator API at `http://localhost:8000`.

## Environment Variables

| Variable | Description | Default |
|---|---|---|
| `VITE_API_URL` | Coordinator API base URL | `/v1` (uses Vite proxy in dev) |

Create a `.env` file to override:

```
VITE_API_URL=https://api.tokenator.deltaops.net/v1
```

## Project Structure

```
src/
  api/
    auth.ts           # Login, signup, logout, token refresh
    chat.ts           # Streaming chat completions (POST-based SSE)
    client.ts         # Shared fetch wrapper with auth headers + 401 retry
    credits.ts        # Balance and spending history
    events.ts         # SSE connection for real-time credit updates
    models.ts         # Available model listing
  components/
    CodeBlock.tsx      # Syntax-highlighted code blocks
    CreditBadge.tsx    # Header credit balance indicator
    ErrorMessage.tsx   # Error display for failed messages
    Header.tsx         # Top bar: logo, new chat, model selector, account menu
    InputArea.tsx      # Chat input with send/stop controls
    Layout.tsx         # Page shell
    MarkdownRenderer.tsx # Markdown rendering with GFM and code highlighting
    MessageBubble.tsx  # Individual chat message (user or assistant)
    MessageList.tsx    # Scrollable message history
    ModelSelector.tsx  # Model dropdown
    StreamingIndicator.tsx # Typing/streaming animation
  context/
    AuthContext.tsx    # Auth state, JWT handling, auto-refresh
    CreditContext.tsx  # Credit balance state, real-time SSE updates
  hooks/
    useChat.ts        # Chat logic: send, stream, stop, clear
    useSSE.ts         # Generic SSE connection hook
  pages/
    ChatPage.tsx       # Main chat interface
    CreditDashboardPage.tsx # Credit balance, earning rate, history
    LoginPage.tsx      # Email + password login
    SignupPage.tsx     # Registration with invite code
  types/
    index.ts          # Shared TypeScript types
  App.tsx             # Router + auth/credit providers
  main.tsx            # Entry point
  index.css           # Tailwind imports + global styles
```

## Key Features

**Streaming Chat** -- Messages stream token-by-token via SSE. Tokens are buffered and flushed at 60fps using `requestAnimationFrame` for smooth rendering. Users can stop generation mid-stream.

**Credit System** -- Real-time credit balance displayed in the header. Balance updates arrive over a persistent SSE connection. All credit checks are server-side; the client only displays balances.

**Authentication** -- JWT-based auth with automatic token refresh (every 14 minutes). Supports login, signup with invite codes, and session persistence via refresh token cookies.

**Markdown Rendering** -- Full GitHub-Flavored Markdown with syntax-highlighted code blocks (highlight.js).

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Vite dev server on port 5173 |
| `npm run build` | Type-check and build for production |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run TypeScript type checking |

## Production Build & Deployment

### Docker

```bash
docker build -t tokenator-web-client .
docker run -p 80:80 tokenator-web-client
```

The Dockerfile uses a multi-stage build:
1. **Build stage** -- `node:22-alpine`, runs `npm ci` and `npm run build`
2. **Serve stage** -- `nginx:alpine`, serves the static build from `/usr/share/nginx/html`

Set `VITE_API_URL` at build time:

```bash
docker build --build-arg VITE_API_URL=https://api.example.com/v1 -t tokenator-web-client .
```

The nginx config handles SPA routing (all paths fall back to `index.html`) and caches hashed static assets for one year.

## Related Services

| Service | Path | Description |
|---|---|---|
| Coordinator | `../coordinator/` | Backend API -- auth, chat, credits, model routing |
| Worker | `../worker/` | GPU/CPU worker node agent |
