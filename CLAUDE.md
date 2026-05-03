# My Meet Server - Core System Documentation

## Project Overview

This is a **Google Meet-like video conferencing backend** built with Node.js, Express, TypeScript, Prisma, and Socket.IO. It provides real-time video/audio calls, screen sharing, and chat within meeting rooms.

## Technology Stack

| Layer | Technology |
|-------|------------|
| Runtime | Node.js |
| Framework | Express.js |
| Language | TypeScript |
| Database | PostgreSQL (via Prisma ORM) |
| Real-time | Socket.IO |
| Media Transport | WebRTC |
| Auth | JWT (access + refresh tokens) |

## Architecture

### 1. Authentication Layer
- Users sign up with email/password (verified via OTP)
- Users can also login with Google OAuth
- JWT tokens: short-lived `accessToken` + long-lived `refreshToken`
- Access token required for all meeting endpoints and Socket.IO connection

### 2. REST API Layer
Manages meeting lifecycle (create, join, list). Base path: `/api/v1`

### 3. Socket.IO Layer
Handles real-time signaling for WebRTC peer connections. Events include:
- Room management (join/leave)
- WebRTC signaling (offer/answer/ice-candidate)
- Media controls (camera/mic/screen-share toggles)
- Chat messages

### 4. WebRTC Layer
Browser-to-browser peer connections for actual video/audio data. The server only facilitates the **signaling** — media never touches the server.

## Data Models

### User
```
id          UUID (PK)
name        String
email       String (unique)
password    String (hashed)
photoUrl    String (default avatar)
role        Enum: ADMIN | USER | MODERATOR
isVerified  Boolean
isBlocked   Boolean
createdAt   DateTime
updatedAt   DateTime
```

### Meeting
```
id          UUID (PK)
roomId      String (unique, 10-char random code like "abc123def4")
title       String
createdById UUID -> User
isActive    Boolean (default true)
createdAt   DateTime
updatedAt   DateTime
```

### MeetingParticipant
```
id          UUID (PK)
meetingId   UUID -> Meeting
userId      UUID -> User
joinedAt    DateTime
leftAt      DateTime (nullable)
```

## How It Works (End-to-End Flow)

```
┌─────────────┐      REST      ┌─────────────┐      WS      ┌─────────────┐
│   Browser   │ ─────────────> │   Server    │ ───────────> │   Browser   │
│  (Caller)   │  create/join   │  (Express   │  Socket.IO   │  (Callee)   │
│             │   meeting      │  + Socket)  │  signaling   │             │
└─────────────┘                └─────────────┘              └─────────────┘
       │                              │                            │
       │      WebRTC Peer Connection  │                            │
       │ <════════════════════════════> (direct browser-to-browser) │
       │                              │                            │
    video/audio                   no media relay               video/audio
```

1. **User authenticates** → receives `accessToken` + `refreshToken`
2. **User creates meeting** via `POST /api/v1/meeting/create` → receives `roomId`
3. **Frontend navigates** to `/meet/:roomId` (private route)
4. **Frontend opens Socket.IO** connection with `accessToken` in auth
5. **Frontend emits `join-room`** event with `roomId`
6. **Server sends `existing-participants`** to the new user
7. **For each existing participant**, frontend creates a WebRTC `RTCPeerConnection`:
   - Creates SDP offer → sends via `offer` event
   - Receives SDP answer via `answer` event
   - Exchanges ICE candidates via `ice-candidate` events
8. **Media streams** flow directly between browsers via WebRTC
9. **Screen share**: replace the video track in existing peer connections
10. **Toggle camera/mic**: emit socket events to update remote UIs
11. **Chat**: emit `send-message`, receive `new-message`

## File Structure

```
src/
├── app/
│   ├── modules/
│   │   ├── auth/          # Authentication (signup, login, OTP, password reset)
│   │   ├── meeting/       # Meeting REST API (create, join, list)
│   │   └── user/          # User management
│   ├── routes/index.ts    # Route registry
│   └── middlewares/
│       └── auth.ts        # JWT verification middleware
├── socket/
│   └── meeting.socket.ts  # Socket.IO signaling server
├── server.ts              # HTTP + Socket.IO bootstrap
├── app.ts                 # Express app configuration
└── config/index.ts        # Environment variables

prisma/
└── schema.prisma          # Database schema
```

## Environment Variables

```env
NODE_ENV=development
PORT=5001
DATABASE_URL=postgresql://user:pass@host:port/db

JWT_SECRET=your-jwt-secret
JWT_EXPIRES_IN=1d
JWT_REFRESH_SECRET=your-refresh-secret
JWT_REFRESH_EXPIRES_IN=365d

BCRYPT_SALT_ROUNDS=12
EMAIL_USER=your-email@gmail.com
EMAIL_USER_PASS=your-app-password
```

## Running the Server

```bash
# Install dependencies
npm install

# Generate Prisma client
npx prisma generate

# Run database migrations
npx prisma migrate dev

# Start development server
npm run dev
```

The server will start on `http://localhost:5001` with Socket.IO attached.

## WebSocket Connection

```javascript
import { io } from 'socket.io-client';

const socket = io('http://localhost:5001', {
  auth: {
    token: 'Bearer YOUR_ACCESS_TOKEN_HERE',
  },
});
```

> **Important**: The token must include the "Bearer " prefix, exactly as stored from login.

## Next Steps for Frontend Development

See the companion documentation files:
- **`API.md`** — Complete REST API and Socket.IO event reference
- **`WEBRTC.md`** — Frontend WebRTC integration guide with code examples
