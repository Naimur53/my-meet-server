# My Meet — Frontend Integration Guide

This document explains how the frontend should interact with the new **Office-Based** backend. All meetings now happen inside **Office Rooms**. There are no more standalone ad-hoc meetings.

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Authentication](#authentication)
3. [Office Management](#office-management)
4. [Room Management](#room-management)
5. [Joining a Meeting](#joining-a-meeting)
6. [WebRTC / Socket.IO Flow](#webrtc--socketio-flow)
7. [Client Links (External Invite)](#client-links-external-invite)
8. [Activity Tracking Dashboard](#activity-tracking-dashboard)
9. [Complete API Reference](#complete-api-reference)

---

## Architecture Overview

```
User
└── creates an Office
    └── Office auto-creates a "General" public room
    └── Owner can add members by email
    └── Owner/Admin can create more rooms (public or private)
        └── Each room can have one active Meeting session at a time
            └── Users join via Socket.IO using the Meeting's roomId
                └── WebRTC peer connections between browsers
```

### Key Concepts

| Term | Meaning |
|------|---------|
| **Office** | Your organization/company workspace |
| **Office Room** | A persistent room inside an office (like `#general`, `#design`, `#client-meet`) |
| **Meeting** | A live video session inside a room. Automatically created when the first person joins, ended when the last person leaves. Has a unique `roomId` (10-char code) used for Socket.IO |
| **Client Link** | A special token for `CLIENT_MEET` rooms. Users who sign up and visit the link are auto-granted room access. |

---

## Authentication

All endpoints (except login/register) require the JWT access token in the `Authorization` header:

```http
Authorization: Bearer YOUR_ACCESS_TOKEN
```

### Socket.IO Connection

```javascript
import { io } from 'socket.io-client';

const socket = io('http://localhost:5001', {
  auth: {
    token: 'Bearer YOUR_ACCESS_TOKEN',
  },
});
```

> **Important**: The token must include the `"Bearer "` prefix.

---

## Office Management

### 1. Create an Office

```http
POST /api/v1/office
Content-Type: application/json
Authorization: Bearer <token>

{
  "name": "Acme Corp",
  "logoUrl": "https://example.com/logo.png"  // optional
}
```

**Response**: Returns the created office. A **General** public room is auto-created. The creator becomes `OWNER`.

### 2. List My Offices

```http
GET /api/v1/office/my-offices
Authorization: Bearer <token>
```

### 3. Get Office Details

```http
GET /api/v1/office/:officeId
Authorization: Bearer <token>
```

Returns office info, all members, and all rooms. Use this to build the office dashboard sidebar.

### 4. Add a Member

```http
POST /api/v1/office/:officeId/members
Authorization: Bearer <token>
Content-Type: application/json

{
  "email": "john@example.com",
  "role": "MEMBER"  // or "ADMIN"
}
```

The user must already be registered in the system. They will be added as an `OfficeMember`.

### 5. Update Member Role

```http
PATCH /api/v1/office/:officeId/members/:userId/role
Authorization: Bearer <token>
Content-Type: application/json

{
  "role": "ADMIN"
}
```

Only the **OWNER** can change roles. Cannot change the owner's role.

### 6. Remove a Member

```http
DELETE /api/v1/office/:officeId/members/:userId
Authorization: Bearer <token>
```

Admins can remove members. Owners can remove anyone including admins. The owner's private room accesses are also cleaned up.

---

## Room Management

### 1. Create a Room

```http
POST /api/v1/office-room
Authorization: Bearer <token>
Content-Type: application/json

{
  "officeId": "office-uuid",
  "name": "Design Team",
  "isPublic": false,       // false = private, needs explicit access
  "type": "CUSTOM"         // or "CLIENT_MEET" for external invite links
}
```

Only **OWNER** or **ADMIN** can create rooms.

### 2. List Rooms in an Office

```http
GET /api/v1/office-room/office/:officeId
Authorization: Bearer <token>
```

Returns all rooms. Each room has a `hasAccess` boolean indicating if the current user can enter it.

### 3. Get Room Details (Active Meeting + Participants)

```http
GET /api/v1/office-room/:roomId
Authorization: Bearer <token>
```

Returns room info + `activeMeeting` (if someone is already inside) with the list of current participants.

Use this to show a **"Who's there"** preview before the user decides to join.

### 4. Update Room

```http
PATCH /api/v1/office-room/:roomId
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "New Room Name",
  "isPublic": true
}
```

### 5. Delete Room

```http
DELETE /api/v1/office-room/:roomId
Authorization: Bearer <token>
```

The **General** room cannot be deleted.

### 6. Grant Access to Private Room

```http
POST /api/v1/office-room/:roomId/access
Authorization: Bearer <token>
Content-Type: application/json

{
  "userId": "user-uuid"
}
```

The `userId` must already be an office member.

### 7. Revoke Access

```http
DELETE /api/v1/office-room/:roomId/access/:userId
Authorization: Bearer <token>
```

---

## Joining a Meeting

There is **no standalone meeting creation** anymore. You always join a room, and the backend handles session creation.

### Step 1: Call the Join API

```http
POST /api/v1/meeting/join
Authorization: Bearer <token>
Content-Type: application/json

{
  "officeRoomId": "room-uuid"
}
```

**Response**:

```json
{
  "success": true,
  "data": {
    "id": "meeting-uuid",
    "roomId": "abc123def4",   // <-- This is what you use for Socket.IO
    "title": "Meeting",
    "isActive": true,
    "createdBy": { ... },
    "participants": [ ... ],
    "officeRoom": {
      "id": "room-uuid",
      "name": "General",
      "officeId": "office-uuid"
    }
  }
}
```

### Step 2: Connect to Socket.IO with `roomId`

```javascript
socket.emit('join-room', {
  roomId: 'abc123def4',   // from the API response above
  user: {
    userId: 'current-user-uuid',
    name: 'John Doe',
    email: 'john@example.com',
    photoUrl: '...',
  },
});
```

### Step 3: Handle Socket Events

```javascript
// You receive existing participants to create peer connections
socket.on('existing-participants', (participants) => {
  participants.forEach((p) => createPeerConnection(p.socketId, p.user));
});

// A new user joined — create an offer
socket.on('user-joined', ({ socketId, user }) => {
  createPeerConnection(socketId, user);
});

// Someone left
socket.on('user-left', ({ socketId }) => {
  closePeerConnection(socketId);
});
```

### Step 4: Leave the Meeting

When the user clicks **Leave** or navigates away:

```javascript
socket.emit('leave-room', { roomId: 'abc123def4' });
socket.disconnect();
```

Also call the REST endpoint for clean tracking:

```http
POST /api/v1/meeting/leave
Authorization: Bearer <token>
Content-Type: application/json

{
  "meetingId": "meeting-uuid"
}
```

### Step 5: End Meeting (Admin/Owner only)

```http
POST /api/v1/meeting/end
Authorization: Bearer <token>
Content-Type: application/json

{
  "meetingId": "meeting-uuid"
}
```

This kicks everyone out and marks the session inactive.

---

## Client Links (External Invite)

For `CLIENT_MEET` rooms, owners/admins can generate a shareable link.

### 1. Generate Client Link

```http
POST /api/v1/office-room/:roomId/client-link
Authorization: Bearer <token>
```

**Response**:

```json
{
  "clientLinkToken": "a1b2c3d4e5f6..."
}
```

Build the frontend link like:

```
https://your-frontend.com/join-room?token=a1b2c3d4e5f6...
```

### 2. User Joins via Client Link

When a signed-up user visits the link, call:

```http
GET /api/v1/office-room/join/client-link?token=a1b2c3d4e5f6...
Authorization: Bearer <token>
```

This automatically grants them access to the room. Then proceed to:

```http
POST /api/v1/meeting/join
{ "officeRoomId": "room-uuid-from-response" }
```

### 3. Revoke Client Link

```http
DELETE /api/v1/office-room/:roomId/client-link
Authorization: Bearer <token>
```

---

## Activity Tracking Dashboard

### My Activity (Personal Stats)

```http
GET /api/v1/tracking/my-activity
Authorization: Bearer <token>
```

**Response Structure**:

```json
{
  "byOffice": [
    {
      "officeId": "...",
      "totalSeconds": 10800,
      "dates": [
        { "date": "2026-06-02", "totalSeconds": 3600, "roomId": "...", "roomName": "General" }
      ]
    }
  ],
  "byRoom": [
    {
      "roomId": "...",
      "roomName": "General",
      "officeId": "...",
      "totalSeconds": 3600,
      "dates": [
        { "date": "2026-06-02", "totalSeconds": 3600 }
      ]
    }
  ],
  "raw": [ ... ]
}
```

### Office Activity

```http
GET /api/v1/tracking/office/:officeId
Authorization: Bearer <token>
```

### Room Activity

```http
GET /api/v1/tracking/room/:roomId
Authorization: Bearer <token>
```

### Members Activity (Admin/Owner only)

```http
GET /api/v1/tracking/office/:officeId/members
Authorization: Bearer <token>
```

Returns every member's total time and daily breakdown.

---

## Complete API Reference

### Office

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/v1/office` | Any user | Create office |
| `GET` | `/api/v1/office/my-offices` | Any user | List my offices |
| `GET` | `/api/v1/office/:id` | Member | Office details |
| `PATCH` | `/api/v1/office/:id` | Owner/Admin | Update office |
| `DELETE` | `/api/v1/office/:id` | Owner | Delete office |

### Office Members

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/v1/office/:id/members` | Member | List members |
| `POST` | `/api/v1/office/:id/members` | Owner/Admin | Add member by email |
| `DELETE` | `/api/v1/office/:id/members/:userId` | Owner/Admin | Remove member |
| `PATCH` | `/api/v1/office/:id/members/:userId/role` | Owner | Change role |

### Office Room

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/v1/office-room` | Owner/Admin | Create room |
| `GET` | `/api/v1/office-room/office/:officeId` | Member | List rooms |
| `GET` | `/api/v1/office-room/:id` | Has Access | Room details + active meeting |
| `PATCH` | `/api/v1/office-room/:id` | Owner/Admin | Update room |
| `DELETE` | `/api/v1/office-room/:id` | Owner/Admin | Delete room |
| `POST` | `/api/v1/office-room/:id/access` | Owner/Admin | Grant access |
| `DELETE` | `/api/v1/office-room/:id/access/:userId` | Owner/Admin | Revoke access |
| `POST` | `/api/v1/office-room/:id/client-link` | Owner/Admin | Generate client link |
| `DELETE` | `/api/v1/office-room/:id/client-link` | Owner/Admin | Remove client link |
| `GET` | `/api/v1/office-room/join/client-link?token=` | Any user | Join via client link |

### Meeting

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/v1/meeting/join` | Has Access | Join/create session |
| `POST` | `/api/v1/meeting/leave` | Participant | Leave session |
| `POST` | `/api/v1/meeting/end` | Owner/Admin/Creator | End session |
| `GET` | `/api/v1/meeting/my-sessions` | Any user | My meeting history |
| `GET` | `/api/v1/meeting/room/:officeRoomId/history` | Member | Room session history |
| `GET` | `/api/v1/meeting/:roomId` | Member | Meeting by room code |

### Tracking

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/v1/tracking/my-activity` | Any user | My activity |
| `GET` | `/api/v1/tracking/office/:officeId` | Member | Office activity |
| `GET` | `/api/v1/tracking/room/:roomId` | Has Access | Room activity |
| `GET` | `/api/v1/tracking/office/:officeId/members` | Owner/Admin | Members activity |

---

## WebRTC / Socket.IO Flow

The Socket.IO layer is unchanged from the original system except for the **access validation** on `join-room`.

```
Frontend                              Backend
   |                                     |
   |--- POST /meeting/join -----------> |  (creates/gets session)
   |<--  { roomId: "abc123def4" } ------|
   |                                     |
   |--- socket.emit("join-room") -----> |  (validates access)
   |<--  "existing-participants" -------|
   |                                     |
   |--- Create RTCPeerConnection ------|
   |--- createOffer()                   |
   |--- socket.emit("offer") ---------> |
   |<--  socket.on("answer") ------------|
   |                                     |
   |--- socket.emit("ice-candidate") -> |
   |<--  socket.on("ice-candidate") ----|
   |                                     |
   |=== Media streams (browser-to-browser) ===|
```

### Socket Events

**Emit**:
- `join-room` `{ roomId, user }`
- `leave-room` `{ roomId }`
- `offer` `{ targetId, offer }`
- `answer` `{ targetId, answer }`
- `ice-candidate` `{ targetId, candidate }`
- `toggle-camera` `{ roomId, isCameraOn }`
- `toggle-mic` `{ roomId, isMicOn }`
- `start-screen-share` `{ roomId }`
- `stop-screen-share` `{ roomId }`
- `send-message` `{ roomId, message }`

**Listen**:
- `existing-participants` — Array of current participants when you join
- `user-joined` — New participant joined
- `user-left` — Participant left
- `offer` — Incoming WebRTC offer
- `answer` — Incoming WebRTC answer
- `ice-candidate` — Incoming ICE candidate
- `participant-updated` — Camera/mic/screen-share state changed
- `new-message` — Chat message
- `join-error` — If access validation fails

---

## Room Access UI Logic

When rendering the room list from `GET /api/v1/office-room/office/:officeId`:

```javascript
rooms.forEach(room => {
  if (room.hasAccess) {
    // Show "Join" button
    // On click: call POST /meeting/join, then socket.emit("join-room")
  } else {
    // Show "No Access" or "Request Access" label
  }
});
```

For **private rooms**, only show the **Grant Access** UI if the current user is an **OWNER** or **ADMIN**.

---

## Recommended Frontend Pages

| Page | APIs Used |
|------|-----------|
| **Dashboard** | `GET /office/my-offices` |
| **Office Detail** | `GET /office/:id`, `GET /office-room/office/:id` |
| **Room View** | `GET /office-room/:id`, then `POST /meeting/join`, then Socket.IO |
| **Members** | `GET /office/:id/members`, `POST /office/:id/members`, `PATCH /office/:id/members/:userId/role` |
| **Room Settings** | `PATCH /office-room/:id`, `POST/DELETE /office-room/:id/access/:userId`, `POST/DELETE /office-room/:id/client-link` |
| **Activity** | `GET /tracking/my-activity`, `GET /tracking/office/:officeId`, `GET /tracking/room/:roomId` |
| **Admin Activity** | `GET /tracking/office/:officeId/members` |

---

## Error Handling

Common HTTP status codes you should handle:

| Code | Meaning | Frontend Action |
|------|---------|---------------|
| `401` | Unauthorized | Redirect to login |
| `403` | Forbidden | Show "You don't have permission" |
| `404` | Not Found | Show "Not found" page |
| `409` | Conflict | Show "Already exists" (e.g., member already in office) |

Socket.IO errors:

| Event | Cause |
|-------|-------|
| `join-error` `{ message: "..." }` | User is not a member, has no room access, or meeting has ended |

---

## Environment Variables (Frontend)

```env
REACT_APP_API_URL=http://localhost:5001/api/v1
REACT_APP_SOCKET_URL=http://localhost:5001
```

> All API paths in this doc already include `/api/v1`. Append the endpoint path to your base URL.
