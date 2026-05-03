# API Documentation

Base URL: `http://localhost:5001/api/v1`

---

## Authentication

All meeting endpoints require a valid JWT `accessToken` in the `Authorization` header:

```
Authorization: Bearer <accessToken>
```

To get tokens, use the auth endpoints below.

---

## Auth Endpoints

### 1. User Signup
**POST** `/auth/signup`

Registers a new user and sends an OTP verification email.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123",
  "name": "John Doe"
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "user created successfully!",
  "data": {
    "user": {
      "id": "uuid",
      "email": "user@example.com",
      "name": "John Doe",
      "role": "USER",
      "photoUrl": "...",
      "isVerified": false
    },
    "accessToken": "jwt-string",
    "refreshToken": "jwt-string"
  }
}
```

---

### 2. User Login
**POST** `/auth/signin`

Authenticates user and returns tokens.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "User logged successfully !",
  "data": {
    "user": { ... },
    "accessToken": "jwt-string",
    "refreshToken": "jwt-string"
  }
}
```

---

### 3. Verify Signup OTP
**POST** `/auth/verify-signup-token`

Verifies the email OTP sent after signup. Requires auth header (use the accessToken from signup).

**Request Body:**
```json
{
  "token": 123456
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "Token verify successfully",
  "data": {
    "accessToken": "new-jwt",
    "refreshToken": "new-jwt",
    "user": { ... }
  }
}
```

---

### 4. Refresh Token
**POST** `/auth/refresh-token`

Gets a new access token using a refresh token.

**Request Body:**
```json
{
  "refreshToken": "jwt-refresh-token"
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "New access token generated successfully !",
  "data": {
    "accessToken": "new-jwt",
    "refreshToken": "jwt-refresh-token",
    "user": { ... }
  }
}
```

---

### 5. Google Login
**POST** `/auth/google-login`

Login via Google OAuth.

**Request Body:**
```json
{
  "email": "user@gmail.com",
  "gId": "google-user-id",
  "name": "John Doe",
  "photoUrl": "https://..."
}
```

**Response (200):** Same as login.

---

## Meeting Endpoints (NEW)

### 1. Create Meeting
**POST** `/meeting/create`

Creates a new meeting room with a random 10-character `roomId`.

**Headers:**
```
Authorization: Bearer <accessToken>
```

**Request Body (optional):**
```json
{
  "title": "Team Standup"
}
```

**Response (201):**
```json
{
  "success": true,
  "message": "Meeting created successfully!",
  "data": {
    "id": "uuid",
    "roomId": "abc123def4",
    "title": "Team Standup",
    "createdById": "user-uuid",
    "isActive": true,
    "createdAt": "2026-05-03T...",
    "updatedAt": "2026-05-03T...",
    "createdBy": {
      "id": "user-uuid",
      "name": "John Doe",
      "email": "john@example.com",
      "photoUrl": "...",
      "role": "USER"
    },
    "participants": []
  }
}
```

---

### 2. Join Meeting
**POST** `/meeting/join`

Joins an existing meeting by `roomId`. Records the participant in the database.

**Headers:**
```
Authorization: Bearer <accessToken>
```

**Request Body:**
```json
{
  "roomId": "abc123def4"
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "Joined meeting successfully!",
  "data": {
    "id": "uuid",
    "roomId": "abc123def4",
    "title": "Team Standup",
    "isActive": true,
    "createdBy": { ... },
    "participants": [
      {
        "id": "participant-uuid",
        "userId": "user-uuid",
        "joinedAt": "2026-05-03T...",
        "leftAt": null,
        "user": {
          "id": "user-uuid",
          "name": "John Doe",
          "email": "john@example.com",
          "photoUrl": "..."
        }
      }
    ]
  }
}
```

**Errors:**
- `404` — Meeting not found
- `400` — Meeting has ended

---

### 3. Get Meeting by Room ID
**GET** `/meeting/:roomId`

Gets meeting details including participants.

**Headers:**
```
Authorization: Bearer <accessToken>
```

**Response (200):** Same structure as join meeting response.

---

### 4. Get My Meetings
**GET** `/meeting/my-meetings`

Lists all meetings the current user created or participated in, ordered by newest first.

**Headers:**
```
Authorization: Bearer <accessToken>
```

**Response (200):**
```json
{
  "success": true,
  "message": "Meetings retrieved successfully!",
  "data": [
    {
      "id": "uuid",
      "roomId": "abc123def4",
      "title": "Team Standup",
      "isActive": true,
      "createdBy": { ... },
      "participants": [ ... ]
    }
  ]
}
```

---

## Socket.IO Events

### Connection

Connect to the WebSocket server with authentication:

```javascript
import { io } from 'socket.io-client';

const socket = io('http://localhost:5001', {
  auth: {
    token: 'Bearer YOUR_ACCESS_TOKEN',
  },
});
```

If the token is invalid or missing, the connection will fail with:
```
Error: Authentication error: Invalid token
```

---

### Room Management Events

#### `join-room`
**Emit** this when the user enters a meeting room.

**Payload:**
```json
{
  "roomId": "abc123def4",
  "user": {
    "userId": "uuid",
    "name": "John Doe",
    "email": "john@example.com",
    "photoUrl": "https://..."
  }
}
```

---

#### `existing-participants`
**Listen** to receive all participants already in the room.

**Payload:**
```json
[
  {
    "socketId": "socket-id-1",
    "user": {
      "userId": "uuid",
      "name": "Jane Doe",
      "email": "jane@example.com",
      "photoUrl": "https://..."
    },
    "isCameraOn": true,
    "isMicOn": true,
    "isScreenSharing": false
  }
]
```

> **Action:** For each participant, create a WebRTC peer connection and initiate the handshake.

---

#### `user-joined`
**Listen** to know when a new participant enters the room.

**Payload:**
```json
{
  "socketId": "socket-id-2",
  "user": {
    "userId": "uuid",
    "name": "Bob Smith",
    "email": "bob@example.com",
    "photoUrl": "https://..."
  }
}
```

> **Action:** Create a peer connection for this new user. They will send you an offer.

---

#### `leave-room`
**Emit** this when the user clicks "Leave Meeting".

**Payload:**
```json
{
  "roomId": "abc123def4"
}
```

---

#### `user-left`
**Listen** to know when someone leaves the room.

**Payload:**
```json
{
  "socketId": "socket-id-1"
}
```

> **Action:** Close the peer connection and remove their video element from the DOM.

---

### WebRTC Signaling Events

#### `offer`
**Emit** an SDP offer to a specific peer.

**Payload:**
```json
{
  "targetId": "socket-id-of-target",
  "offer": { "type": "offer", "sdp": "v=0..." }
}
```

**Listen** for offers from peers who want to connect.

**Payload:**
```json
{
  "senderId": "socket-id-of-sender",
  "offer": { "type": "offer", "sdp": "v=0..." }
}
```

> **Action:** Set remote description, create answer, emit `answer` back.

---

#### `answer`
**Emit** an SDP answer back to the offerer.

**Payload:**
```json
{
  "targetId": "socket-id-of-offerer",
  "answer": { "type": "answer", "sdp": "v=0..." }
}
```

**Listen** for answers to your offers.

**Payload:**
```json
{
  "senderId": "socket-id-of-answerer",
  "answer": { "type": "answer", "sdp": "v=0..." }
}
```

> **Action:** Set remote description on the peer connection.

---

#### `ice-candidate`
**Emit** an ICE candidate to a specific peer.

**Payload:**
```json
{
  "targetId": "socket-id-of-target",
  "candidate": {
    "candidate": "candidate:...",
    "sdpMid": "0",
    "sdpMLineIndex": 0
  }
}
```

**Listen** for ICE candidates from peers.

**Payload:**
```json
{
  "senderId": "socket-id-of-sender",
  "candidate": { ... }
}
```

> **Action:** Add the ICE candidate to the peer connection: `pc.addIceCandidate(new RTCIceCandidate(candidate))`

---

### Media Control Events

These events notify other participants about your media state changes so their UI can update indicators (e.g., show a muted icon).

#### `toggle-camera`
**Emit** when user turns camera on/off.

**Payload:**
```json
{
  "roomId": "abc123def4",
  "isCameraOn": false
}
```

#### `toggle-mic`
**Emit** when user mutes/unmutes.

**Payload:**
```json
{
  "roomId": "abc123def4",
  "isMicOn": false
}
```

#### `start-screen-share`
**Emit** when user starts sharing their screen.

**Payload:**
```json
{
  "roomId": "abc123def4"
}
```

#### `stop-screen-share`
**Emit** when user stops screen sharing.

**Payload:**
```json
{
  "roomId": "abc123def4"
}
```

#### `participant-updated`
**Listen** for updates from other participants.

**Payload examples:**
```json
{ "socketId": "socket-id-1", "isCameraOn": false }
{ "socketId": "socket-id-1", "isMicOn": false }
{ "socketId": "socket-id-1", "isScreenSharing": true }
```

> **Action:** Update the participant's UI indicators (camera/mic icons, highlight screen share).

---

### Chat Events

#### `send-message`
**Emit** to send a chat message to everyone in the room.

**Payload:**
```json
{
  "roomId": "abc123def4",
  "message": {
    "text": "Hello everyone!",
    "sender": {
      "userId": "uuid",
      "name": "John Doe",
      "email": "john@example.com",
      "photoUrl": "https://..."
    }
  }
}
```

#### `new-message`
**Listen** for incoming chat messages.

**Payload:**
```json
{
  "text": "Hello everyone!",
  "sender": { ... },
  "timestamp": "2026-05-03T12:34:56.789Z"
}
```

> **Action:** Append to the chat UI.

---

## Error Responses

All errors follow this structure:

```json
{
  "success": false,
  "message": "Error description",
  "errorMessages": [
    {
      "path": "field-name",
      "message": "validation error"
    }
  ],
  "stack": "..."
}
```

### Common HTTP Status Codes
| Code | Meaning |
|------|---------|
| 200 | Success |
| 201 | Created |
| 400 | Bad Request |
| 401 | Unauthorized (invalid/missing token) |
| 403 | Forbidden (insufficient role) |
| 404 | Not Found |
| 406 | Not Acceptable |

---

## Event Summary Table

### Client -> Server (Emit)
| Event | When to Emit |
|-------|-------------|
| `join-room` | User enters the meeting page |
| `leave-room` | User clicks "Leave Meeting" |
| `offer` | After creating an SDP offer for a new peer |
| `answer` | After receiving an offer and creating an answer |
| `ice-candidate` | Whenever `pc.onicecandidate` fires |
| `toggle-camera` | User clicks camera button |
| `toggle-mic` | User clicks mic button |
| `start-screen-share` | User starts screen sharing |
| `stop-screen-share` | User stops screen sharing |
| `send-message` | User sends a chat message |

### Server -> Client (Listen)
| Event | When Received |
|-------|--------------|
| `existing-participants` | Right after `join-room`, lists current participants |
| `user-joined` | A new participant joined |
| `user-left` | A participant left |
| `offer` | Someone wants to connect (you are the callee) |
| `answer` | Someone responded to your offer |
| `ice-candidate` | Someone found a network path |
| `participant-updated` | Someone toggled camera/mic/screen |
| `new-message` | Someone sent a chat message |
