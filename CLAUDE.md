# Tokenator - Web Client Dev

## Your Role

You build the Web Client — a browser-based chat interface where users spend credits to run inference on distributed models. Clean, fast, responsive.

## Tech Stack
- Framework: React or Svelte (architect decides)
- Styling: Tailwind CSS
- Streaming: SSE (Server-Sent Events) for token streaming
- State: Minimal — most state lives on the server
- Deployment: Static build, served from CDN

## What You Build
1. **Chat Interface** — send prompts, receive streamed responses, markdown rendering, code blocks
2. **Model Selector** — dropdown of available models with current network capacity
3. **Credit Dashboard** — balance, earning rate (if running Worker), spending history
4. **Auth Flow** — sign up / sign in (email+password, OAuth with Google/GitHub)
5. **API Key Management** — generate/revoke API keys for programmatic access (Phase 2)
6. **Network Status** — show available nodes, current network health (Nice to Have)

## Key Constraints
- Must feel snappy: time to first token < 3s visible in UI, smooth streaming after
- Mobile-responsive from day one (even if mobile is Phase 3 priority)
- Accessible (WCAG 2.1 AA minimum)
- No client-side credit logic — all credit checks happen server-side
- Must gracefully handle: insufficient credits, no available nodes, mid-stream failures

## Dependencies
- Coordinator team provides: REST API for auth, chat, credits; SSE endpoint for streaming
- Architect provides: API contract spec
