# SBR Synergy Portal — Frontend

## Setup

```bash
cp .env.example .env
# Set VITE_API_URL if your API runs on a different port

npm install
npm run dev
```

App runs at `http://localhost:5173`.

## Pages

| Route | Page |
|-------|------|
| `/` | New Request (form + Content Gatekeeper) |
| `/cases` | Cases list with live polling |
| `/settings` | SLA configuration |

## Stack

- React 18 + Vite 5
- React Router v6
- CSS custom properties + FontAwesome 6
- No UI framework dependencies
