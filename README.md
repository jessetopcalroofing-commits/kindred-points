# KindredPoints

Track the kindness you share. Give credit where love is due.

## Stack

- **Frontend:** React + Vite + Tailwind CSS
- **Backend:** Cloudflare Workers (Hono) + D1
- **Auth:** Invite code pairing + local session

## Setup

```bash
# API
cd api
npm install
npm run db:init
npm run dev

# Frontend
cd frontend
npm install
npm run dev
```

## Features (Phase 1)

- Create/join circles (couple, family, friends)
- Log credits with categories (Small 1pt, Medium 3pt, Big 5pt, Epic 10pt)
- Credit feed with confirm/react/pin
- IOUs — make promises, fulfill them later
- Streaks and member stats
- Invite code sharing
