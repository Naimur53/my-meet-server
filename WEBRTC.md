# Frontend WebRTC Integration Guide

This guide explains how to build the frontend for the video meeting system.

## Table of Contents
1. [Tech Stack Recommendations](#tech-stack-recommendations)
2. [Project Structure](#project-structure)
3. [Authentication Flow](#authentication-flow)
4. [Meeting Room Page](#meeting-room-page)
5. [WebRTC Implementation](#webrtc-implementation)
6. [Screen Sharing](#screen-sharing)
7. [Media Controls](#media-controls)
8. [Chat](#chat)
9. [Handling Reconnection](#handling-reconnection)
10. [Complete Example Component](#complete-example-component)

---

## Tech Stack Recommendations

| Library | Purpose |
|---------|---------|
| React / Vue / Angular | UI framework |
| Socket.IO Client | Real-time signaling |
| React Router / Vue Router | Navigation to `/meet/:roomId` |
| Tailwind CSS / Material UI | Styling |

---

## Project Structure (React Example)

```
src/
├── components/
│   ├── VideoGrid.tsx        # Displays all video elements
│   ├── Participant.tsx      # Single participant video + controls
│   ├── ChatPanel.tsx        # Chat sidebar
│   ├── MeetingControls.tsx  # Mic, Camera, ScreenShare, Leave buttons
│   └── Auth/
│       ├── Login.tsx
│       └── Signup.tsx
├── hooks/
│   ├── useAuth.ts           # Auth state + token management
│   ├── useSocket.ts         # Socket.IO connection
│   ├── useWebRTC.ts         # Peer connection management
│   └── useMeeting.ts        # Meeting API calls
├── pages/
│   ├── Home.tsx             # Landing / create meeting
│   └── MeetingRoom.tsx      # The actual meeting page
├── services/
│   ├── api.ts               # Axios instance with auth header
│   └── socket.ts            # Socket.IO singleton
└── types/
    └── index.ts             # TypeScript interfaces
```

---

## Authentication Flow

### 1. Login Page
```typescript
// services/api.ts
import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:5001/api/v1',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) {
    config.headers.Authorization = token; // stored with "Bearer " prefix
  }
  return config;
});

export default api;
```

### 2. Login & Token Storage
```typescript
const login = async (email: string, password: string) => {
  const { data } = await api.post('/auth/signin', { email, password });
  
  localStorage.setItem('accessToken', `Bearer ${data.data.accessToken}`);
  localStorage.setItem('refreshToken', data.data.refreshToken);
  localStorage.setItem('user', JSON.stringify(data.data.user));
  
  // Navigate to home/dashboard
  navigate('/');
};
```

### 3. Private Route Guard
```typescript
// Redirect unauthenticated users to /login
// After login, redirect to /meet or show a "New Meeting" button
```

---

## Meeting Room Page

### 1. Create or Join a Meeting

**Create Meeting:**
```typescript
const createMeeting = async (title?: string) => {
  const { data } = await api.post('/meeting/create', { title });
  const roomId = data.data.roomId;
  navigate(`/meet/${roomId}`);
};
```

**Join Meeting:**
```typescript
const joinMeeting = async (roomId: string) => {
  await api.post('/meeting/join', { roomId });
  navigate(`/meet/${roomId}`);
};
```

### 2. Route Definition
```typescript
// App.tsx
<Route path="/meet/:roomId" element={<PrivateRoute><MeetingRoom /></PrivateRoute>} />
```

---

## WebRTC Implementation

### Core Concepts

WebRTC allows direct browser-to-browser communication. The **server does NOT handle media**. It only helps browsers find each other (signaling).

For N participants in a room, each browser maintains **N-1 peer connections** (mesh topology). Good for small meetings (up to ~8 people).

### Step-by-Step Setup

#### 1. Get Local Media Stream
```typescript
const getLocalStream = async () => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: true,
    });
    return stream;
  } catch (err) {
    console.error('Failed to get media:', err);
    throw err;
  }
};
```

#### 2. Create a Peer Connection
```typescript
const createPeerConnection = (
  targetId: string,
  localStream: MediaStream,
  onRemoteStream: (id: string, stream: MediaStream) => void
) => {
  const pc = new RTCPeerConnection({
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' }, // Free Google STUN
      // Add TURN server for production
    ],
  });

  // Add local tracks to the connection
  localStream.getTracks().forEach((track) => {
    pc.addTrack(track, localStream);
  });

  // Handle remote stream
  pc.ontrack = (event) => {
    onRemoteStream(targetId, event.streams[0]);
  };

  // Handle ICE candidates
  pc.onicecandidate = (event) => {
    if (event.candidate) {
      socket.emit('ice-candidate', {
        targetId,
        candidate: event.candidate,
      });
    }
  };

  return pc;
};
```

#### 3. Initiate Connection (Caller)
```typescript
const initiateConnection = async (targetId: string, pc: RTCPeerConnection) => {
  const offer = await pc.createOffer();
  await pc.setLocalDescription(offer);
  
  socket.emit('offer', {
    targetId,
    offer,
  });
};
```

#### 4. Handle Incoming Offer (Callee)
```typescript
const handleOffer = async (
  senderId: string,
  offer: RTCSessionDescriptionInit,
  localStream: MediaStream,
  onRemoteStream: (id: string, stream: MediaStream) => void
) => {
  const pc = createPeerConnection(senderId, localStream, onRemoteStream);
  peers[senderId] = pc;

  await pc.setRemoteDescription(offer);
  const answer = await pc.createAnswer();
  await pc.setLocalDescription(answer);

  socket.emit('answer', {
    targetId: senderId,
    answer,
  });
};
```

#### 5. Handle Answer
```typescript
const handleAnswer = async (senderId: string, answer: RTCSessionDescriptionInit) => {
  const pc = peers[senderId];
  if (pc) {
    await pc.setRemoteDescription(answer);
  }
};
```

#### 6. Handle ICE Candidate
```typescript
const handleIceCandidate = async (senderId: string, candidate: RTCIceCandidateInit) => {
  const pc = peers[senderId];
  if (pc) {
    await pc.addIceCandidate(new RTCIceCandidate(candidate));
  }
};
```

---

## Screen Sharing

Screen sharing replaces your camera video track with a screen capture track in all peer connections.

```typescript
const startScreenShare = async () => {
  try {
    const screenStream = await navigator.mediaDevices.getDisplayMedia({
      video: true,
      audio: true,
    });

    const screenTrack = screenStream.getVideoTracks()[0];

    // Replace track in all peer connections
    Object.values(peers).forEach((pc) => {
      const sender = pc.getSenders().find(
        (s) => s.track?.kind === 'video'
      );
      if (sender) {
        sender.replaceTrack(screenTrack);
      }
    });

    // Replace local video preview
    localVideoRef.current.srcObject = screenStream;

    // Notify others
    socket.emit('start-screen-share', { roomId });

    // Handle when user clicks "Stop sharing" in browser UI
    screenTrack.onended = () => {
      stopScreenShare();
    };

    setIsScreenSharing(true);
  } catch (err) {
    console.error('Screen share failed:', err);
  }
};

const stopScreenShare = async () => {
  const cameraStream = await navigator.mediaDevices.getUserMedia({
    video: true,
    audio: true,
  });
  const cameraTrack = cameraStream.getVideoTracks()[0];

  // Replace screen track back to camera in all peers
  Object.values(peers).forEach((pc) => {
    const sender = pc.getSenders().find(
      (s) => s.track?.kind === 'video'
    );
    if (sender) {
      sender.replaceTrack(cameraTrack);
    }
  });

  localVideoRef.current.srcObject = cameraStream;
  socket.emit('stop-screen-share', { roomId });
  setIsScreenSharing(false);
};
```

---

## Media Controls

### Toggle Camera
```typescript
const toggleCamera = () => {
  const videoTrack = localStream.getVideoTracks()[0];
  if (videoTrack) {
    videoTrack.enabled = !videoTrack.enabled;
    setIsCameraOn(videoTrack.enabled);
    socket.emit('toggle-camera', {
      roomId,
      isCameraOn: videoTrack.enabled,
    });
  }
};
```

### Toggle Microphone
```typescript
const toggleMic = () => {
  const audioTrack = localStream.getAudioTracks()[0];
  if (audioTrack) {
    audioTrack.enabled = !audioTrack.enabled;
    setIsMicOn(audioTrack.enabled);
    socket.emit('toggle-mic', {
      roomId,
      isMicOn: audioTrack.enabled,
    });
  }
};
```

### Leave Meeting
```typescript
const leaveMeeting = () => {
  // Close all peer connections
  Object.values(peers).forEach((pc) => pc.close());
  
  // Stop local media
  localStream.getTracks().forEach((track) => track.stop());
  
  // Notify server
  socket.emit('leave-room', { roomId });
  
  // Navigate away
  navigate('/');
};
```

---

## Chat

```typescript
// Send message
const sendMessage = (text: string) => {
  const user = JSON.parse(localStorage.getItem('user')!);
  socket.emit('send-message', {
    roomId,
    message: {
      text,
      sender: {
        userId: user.id,
        name: user.name,
        email: user.email,
        photoUrl: user.photoUrl,
      },
    },
  });
};

// Receive messages
useEffect(() => {
  socket.on('new-message', (message) => {
    setMessages((prev) => [...prev, message]);
  });
  
  return () => {
    socket.off('new-message');
  };
}, []);
```

---

## Handling Reconnection

Socket.IO automatically reconnects, but peer connections do not. After reconnect:

1. Re-emit `join-room`
2. The server will send `existing-participants`
3. Re-create all peer connections

```typescript
socket.on('connect', () => {
  if (roomId && localStream) {
    socket.emit('join-room', { roomId, user: currentUser });
  }
});
```

---

## Complete Example Component

```typescript
// pages/MeetingRoom.tsx
import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import api from '../services/api';

interface Participant {
  socketId: string;
  user: {
    userId: string;
    name: string;
    email: string;
    photoUrl?: string;
  };
  isCameraOn: boolean;
  isMicOn: boolean;
  isScreenSharing: boolean;
  stream?: MediaStream;
}

export default function MeetingRoom() {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  const [participants, setParticipants] = useState<Map<string, Participant>>(new Map());
  const [isCameraOn, setIsCameraOn] = useState(true);
  const [isMicOn, setIsMicOn] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [messages, setMessages] = useState<any[]>([]);
  
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const peersRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const socketRef = useRef<any>(null);
  const currentUser = JSON.parse(localStorage.getItem('user') || '{}');

  useEffect(() => {
    const init = async () => {
      // 1. Get local media
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });
      localStreamRef.current = stream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }

      // 2. Connect socket
      const token = localStorage.getItem('accessToken');
      const socket = io('http://localhost:5001', {
        auth: { token },
      });
      socketRef.current = socket;

      // 3. Join room
      socket.emit('join-room', {
        roomId,
        user: {
          userId: currentUser.id,
          name: currentUser.name,
          email: currentUser.email,
          photoUrl: currentUser.photoUrl,
        },
      });

      // 4. Handle existing participants
      socket.on('existing-participants', (existing: Participant[]) => {
        existing.forEach((p) => {
          createPeerConnection(p.socketId, true, stream);
        });
      });

      // 5. Handle new user
      socket.on('user-joined', ({ socketId, user }: any) => {
        setParticipants((prev) => {
          const next = new Map(prev);
          next.set(socketId, { socketId, user, isCameraOn: true, isMicOn: true, isScreenSharing: false });
          return next;
        });
        // They will send us an offer
      });

      // 6. WebRTC signaling
      socket.on('offer', async ({ senderId, offer }: any) => {
        const pc = createPeerConnection(senderId, false, stream);
        await pc.setRemoteDescription(offer);
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit('answer', { targetId: senderId, answer });
      });

      socket.on('answer', async ({ senderId, answer }: any) => {
        const pc = peersRef.current.get(senderId);
        if (pc) await pc.setRemoteDescription(answer);
      });

      socket.on('ice-candidate', async ({ senderId, candidate }: any) => {
        const pc = peersRef.current.get(senderId);
        if (pc) await pc.addIceCandidate(new RTCIceCandidate(candidate));
      });

      // 7. Media updates
      socket.on('participant-updated', ({ socketId, ...updates }: any) => {
        setParticipants((prev) => {
          const next = new Map(prev);
          const p = next.get(socketId);
          if (p) next.set(socketId, { ...p, ...updates });
          return next;
        });
      });

      // 8. Chat
      socket.on('new-message', (msg: any) => {
        setMessages((prev) => [...prev, msg]);
      });

      // 9. User left
      socket.on('user-left', ({ socketId }: any) => {
        peersRef.current.get(socketId)?.close();
        peersRef.current.delete(socketId);
        setParticipants((prev) => {
          const next = new Map(prev);
          next.delete(socketId);
          return next;
        });
      });
    };

    init();

    return () => {
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
      peersRef.current.forEach((pc) => pc.close());
      socketRef.current?.emit('leave-room', { roomId });
      socketRef.current?.disconnect();
    };
  }, [roomId]);

  const createPeerConnection = (targetId: string, isInitiator: boolean, localStream: MediaStream) => {
    const pc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
    });

    peersRef.current.set(targetId, pc);

    localStream.getTracks().forEach((track) => pc.addTrack(track, localStream));

    pc.ontrack = (e) => {
      setParticipants((prev) => {
        const next = new Map(prev);
        const p = next.get(targetId);
        if (p) next.set(targetId, { ...p, stream: e.streams[0] });
        return next;
      });
    };

    pc.onicecandidate = (e) => {
      if (e.candidate) {
        socketRef.current.emit('ice-candidate', {
          targetId,
          candidate: e.candidate,
        });
      }
    };

    if (isInitiator) {
      pc.createOffer().then((offer) => {
        pc.setLocalDescription(offer);
        socketRef.current.emit('offer', { targetId, offer });
      });
    }

    return pc;
  };

  const toggleCamera = () => {
    const track = localStreamRef.current?.getVideoTracks()[0];
    if (track) {
      track.enabled = !track.enabled;
      setIsCameraOn(track.enabled);
      socketRef.current.emit('toggle-camera', { roomId, isCameraOn: track.enabled });
    }
  };

  const toggleMic = () => {
    const track = localStreamRef.current?.getAudioTracks()[0];
    if (track) {
      track.enabled = !track.enabled;
      setIsMicOn(track.enabled);
      socketRef.current.emit('toggle-mic', { roomId, isMicOn: track.enabled });
    }
  };

  const leaveMeeting = () => {
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    peersRef.current.forEach((pc) => pc.close());
    socketRef.current?.emit('leave-room', { roomId });
    navigate('/');
  };

  return (
    <div className="meeting-room">
      {/* Local Video */}
      <video ref={localVideoRef} autoPlay muted playsInline className="local-video" />

      {/* Remote Videos */}
      {Array.from(participants.values()).map((p) => (
        <div key={p.socketId}>
          {p.stream && (
            <video
              autoPlay
              playsInline
              ref={(el) => {
                if (el) el.srcObject = p.stream!;
              }}
            />
          )}
          <span>{p.user.name}</span>
          {!p.isCameraOn && <span>Camera Off</span>}
          {!p.isMicOn && <span>Muted</span>}
          {p.isScreenSharing && <span>Sharing Screen</span>}
        </div>
      ))}

      {/* Controls */}
      <div className="controls">
        <button onClick={toggleCamera}>{isCameraOn ? 'Camera Off' : 'Camera On'}</button>
        <button onClick={toggleMic}>{isMicOn ? 'Mute' : 'Unmute'}</button>
        <button onClick={leaveMeeting} className="leave">Leave</button>
      </div>
    </div>
  );
}
```

---

## Important Production Considerations

### 1. TURN Server
The free Google STUN server only helps find public IPs. Users behind corporate firewalls or symmetric NAT need a **TURN server** to relay media.

**Options:**
- **Twilio** (paid, easy setup)
- **Coturn** (self-hosted, open source)
- **Cloudflare Calls** (paid)

Update `iceServers`:
```typescript
new RTCPeerConnection({
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    {
      urls: 'turn:your-turn-server.com:3478',
      username: 'user',
      credential: 'pass',
    },
  ],
});
```

### 2. Mesh vs. SFU
For meetings with more than ~8 people, use an **SFU** (Selective Forwarding Unit) like:
- **Mediasoup** (Node.js)
- **Jitsi Videobridge** (Java)
- **LiveKit** (Go, cloud-hosted option)

Instead of N-1 peer connections per user, each user sends 1 stream to the SFU and receives N-1 streams from it.

### 3. HTTPS Required
`getUserMedia()` only works on HTTPS or localhost. Deploy with SSL.

### 4. Mobile Considerations
- Handle orientation changes
- Use `playsInline` attribute on video elements (required for iOS)
- Consider using `getUserMedia({ facingMode: 'user' })` for front camera

### 5. Cleanup
Always stop tracks and close connections when leaving:
```typescript
stream.getTracks().forEach(track => track.stop());
pc.close();
```

---

## Quick Start Checklist

- [ ] Install `socket.io-client` in your frontend project
- [ ] Create `api.ts` axios instance with auth interceptor
- [ ] Build login/signup pages that store tokens in `localStorage`
- [ ] Create `/meet/:roomId` route protected by auth
- [ ] Implement Socket.IO connection with token auth
- [ ] Get local media with `getUserMedia()`
- [ ] Handle `existing-participants` and `user-joined`
- [ ] Create `RTCPeerConnection` for each peer
- [ ] Exchange `offer`, `answer`, and `ice-candidate`
- [ ] Display remote streams in `<video>` elements
- [ ] Add camera/mic toggle buttons
- [ ] Implement screen sharing with `getDisplayMedia()`
- [ ] Add chat panel with `send-message` / `new-message`
- [ ] Handle `user-left` to clean up connections
- [ ] Add a "Leave Meeting" button
