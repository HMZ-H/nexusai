# NexusAI — Full-Stack AI Chat (Go + MongoDB + Next.js)

NexusAI is a modern AI chat application with a Go REST API, MongoDB persistence, JWT auth, and a polished Next.js + Tailwind CSS frontend. It integrates with OpenAI for responses and supports a freemium model for anonymous users.

## Features
- Chat sessions with history and timestamps
- Prompt presets and quick actions
- File attachment (drag & drop) description handling
- Voice input via Web Speech API
- Light/Dark theme (class-based, explicit classes)
- Signup, login, profile settings, change password
- Anonymous message limit with friendly upgrade prompt

## Tech Stack
- **Backend**: Go, net/http, MongoDB driver, JWT
- **Frontend**: Next.js (App Router), React, TypeScript, Tailwind CSS
- **Database**: MongoDB
- **AI Provider**: OpenAI (mocked test mode supported)

## Repository Layout
```
backend/            # Go services (Delivery, Domain, Usecases, Repositories, Infrastructure)
frontend/           # Next.js app (App Router)
```

## Prerequisites
- Go 1.21+
- Node.js 18+
- MongoDB running locally or remotely
- OpenAI API key (or enable test mode)

## Environment Variables
Create these files.

`backend/.env`
```
MONGO_URI=mongodb://localhost:27017/
JWT_SECRET=replace-with-a-strong-secret
OPENAI_API_KEY=sk-...
# Optional: when true, backend returns mocked AI responses
TEST_MODE=false
# Anonymous free message limit per session
ANON_LIMIT=4
# Backend server port
PORT=8080
```

`frontend/.env.local`
```
# Where the Go API is running
NEXT_PUBLIC_API_BASE=http://localhost:8080
```

## Run Locally
Open two terminals from the project root.

Backend (PowerShell on Windows):
```
cd backend
$env:GOFLAGS="-trimpath"
go run Delivery/main.go
```
API: http://localhost:8080

Frontend:
```
cd frontend
npm install
npm run dev
```
App: http://localhost:3000

## Key API Endpoints
- POST `/chat` — send a message; respects anonymous limits; returns AI reply and remaining quota
- POST `/signup` — create account
- POST `/login` — obtain JWT
- GET  `/profile` — fetch current user profile (auth)
- POST `/profile/update` — update profile (auth)
- POST `/profile/change-password` — change password (auth)
- GET  `/prompts` — prompt presets

All browser requests use credentials (cookies) for anonymous session tracking. For authenticated calls, send `Authorization: Bearer <token>`.

## Theming
Tailwind is configured with `darkMode: 'class'`. The UI toggles the root class between `dark` and `light` and uses explicit theme-aware classes throughout the app for consistent visuals.

## Freemium Limits
Anonymous users have a capped number of messages per session. Backend returns 403 with code `FREE_LIMIT_EXCEEDED` when the quota is reached. The frontend then prompts the user to sign up.

## Deployment
- **Frontend (Vercel)**: set `NEXT_PUBLIC_API_BASE` to your backend URL
- **Backend (Railway/Render)**: set environment variables from the backend `.env` example
- **MongoDB**: use a managed cluster (e.g., Atlas); set `MONGO_URI`

For detailed steps, see `DEPLOYMENT.md`.

## Troubleshooting
- **Failed to fetch / CORS**: ensure backend sets CORS headers; frontend uses `credentials: 'include'`
- **Limit not working**: verify session cookie persists and `ANON_LIMIT` is set
- **Voice input**: supported in Chromium-based browsers; allow microphone permissions

## License
MIT
