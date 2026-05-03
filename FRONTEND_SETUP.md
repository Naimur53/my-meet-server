# My Meet - Frontend Project Setup

This is the recommended starting point for your **My Meet** frontend application.

## Quick Start

```bash
# 1. Create new React + TypeScript project
npx create-react-app my-meet-client --template typescript
# or with Vite:
# npm create vite@latest my-meet-client -- --template react-ts

cd my-meet-client

# 2. Install dependencies
npm install socket.io-client axios react-router-dom
npm install -D @types/socket.io-client

# 3. Start development
npm run dev
```

## Required Environment Variables

Create a `.env` file:

```env
REACT_APP_API_URL=http://localhost:5001/api/v1
REACT_APP_SOCKET_URL=http://localhost:5001
```

## Key Files to Create

Based on the `WEBRTC.md` guide, create these files in your new project:

1. `src/services/api.ts` — Axios instance with auth interceptor
2. `src/services/socket.ts` — Socket.IO singleton
3. `src/pages/Login.tsx` — Authentication page
4. `src/pages/Home.tsx` — Create/join meeting dashboard
5. `src/pages/MeetingRoom.tsx` — The video meeting room (see `WEBRTC.md` for full code)
6. `src/components/MeetingControls.tsx` — Mic, Camera, ScreenShare, Leave buttons
7. `src/components/ChatPanel.tsx` — In-meeting chat
8. `src/components/ParticipantGrid.tsx` — Video grid layout

## Documentation

- **`API.md`** — Complete REST API and Socket.IO event reference
- **`WEBRTC.md`** — Full frontend WebRTC integration guide with code examples
- **`CLAUDE.md`** — Backend system overview and architecture

Read them in this order:
1. `CLAUDE.md` — Understand the system
2. `API.md` — Know all endpoints and events
3. `WEBRTC.md` — Build the frontend

## Authentication Notes

- Store `accessToken` with the `Bearer ` prefix: `Bearer eyJhbG...`
- Pass this exact string in:
  - Axios `Authorization` header
  - Socket.IO `auth.token`
- When the token expires, call `POST /auth/refresh-token` to get a new one

## Meeting Flow

1. User logs in → gets token
2. Home page shows "New Meeting" and "Join Meeting" buttons
3. Click "New Meeting" → `POST /meeting/create` → navigate to `/meet/:roomId`
4. Click "Join Meeting" → prompt for room ID → `POST /meeting/join` → navigate
5. MeetingRoom mounts:
   - Opens Socket.IO connection
   - Gets local camera/mic
   - Emits `join-room`
   - Sets up WebRTC peer connections
   - Renders video grid
6. User clicks Leave → cleanup → navigate to Home

## Troubleshooting

**Camera not working?**
- Ensure you're on `localhost` or `https://`
- Check browser permissions for camera/microphone

**No remote video?**
- Check browser console for WebRTC errors
- Verify both users are connected to Socket.IO (`user-joined` event fires)
- Ensure STUN server is reachable (firewall may block UDP)

**Socket connection rejected?**
- Verify token includes `Bearer ` prefix
- Check server is running on port 5001
