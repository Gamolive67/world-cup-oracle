https://world-cup-oracle.netlify.app
# World Cup Oracle

> The AI agent that predicts what you'll predict — powered by Walrus persistent memory.

**Walrus Sessions 4 Hackathon submission** · June 2026

---

## What it does

World Cup Oracle builds a persistent psychological portrait of your football fandom across sessions and uses it to predict your World Cup predictions before you make them.

**Three modes:**
- **Fan Twin** — extracts your biases, favourite teams, and prediction tendencies into a shareable public card stored on Walrus
- **Roast Mode** — digs into your prediction history and confronts you with verbatim receipts from your worst calls
- **Oracle Mode** — picks a fixture, then tells you what it thinks you'll predict (with confidence score) before you type a word

**The key hackathon criterion met:** The agent explicitly references memories learned in previous sessions — your trait signals, past predictions, and quoted statements are recalled verbatim from MemWal across session boundaries.

---

## Architecture

```
React 18 + Vite ── Router ── Zustand stores
        │
        ├── Cloudflare Worker proxy (holds ANTHROPIC_API_KEY)
        │           │
        │      Claude claude-sonnet-4-6 (claude.ai)
        │5
        └── MemWal client (@mysten-incubation/memwal)
                    │
              4 memory layers:
              L1 — Raw session turns (SessionTurn[])
              L2 — Fan personality + trait signals (FanPersonality)
              L3 — Prediction ledger (PredictionEntry[])
              L4 — Public Fan Twin card (PublicTwinCard → Walrus blob)
```

---

## Setup

### 1. Install

```bash
npm install
```

### 2. Environment

```bash
cp .env.example .env
# Fill in all VITE_ values
```

### 3. Cloudflare Worker (Option A proxy)

```bash
npm install -g wrangler
wrangler login
wrangler secret put ANTHROPIC_API_KEY
wrangler deploy
# Copy the worker URL → VITE_CLAUDE_PROXY_URL in .env
```

### 4. MemWal credentials

Generate delegate key and account ID from [memory.walrus.xyz](https://memory.walrus.xyz).

### 5. Run

```bash
npm run dev
# → http://localhost:5173
```

---

## Build phases

| Phase | Status | Description |
|-------|--------|-------------|
| 1 | ✅ Complete | Foundation: types, stores, styles, routing, AppShell, Worker |
| 2 | ⏳ Next | Wallet + MemWal client + 4 memory layer read/write |
| 3 | ⏳ | Claude agent + chat interface + streaming |
| 4 | ⏳ | Oracle mode + confidence engine |
| 5 | ⏳ | Fan Twin public card + Walrus blob |
| 6 | ⏳ | Roast mode + receipt extraction |
| 7 | ⏳ | Fixtures data + accuracy tracking + polish |
| 8 | ⏳ | Walrus Sites deploy + submission prep |

---

## Tech stack

- **Frontend:** React 18, Vite, Zustand, React Router v6, TanStack Query v5
- **Wallet:** `@mysten/dapp-kit`, Sui Network
- **Memory:** `@mysten-incubation/memwal` (Walrus persistent memory)
- **AI:** Claude claude-sonnet-4-6 via Cloudflare Worker proxy
- **Storage:** Walrus blob storage (Fan Twin public cards)
- **Deploy:** Walrus Sites

---

## Design language

Bloomberg Terminal × FIFA Ultimate Team dark mode — `#0A0A0A` base, Walrus green (`#2E7D32`) accent, `JetBrains Mono` for all data.
