import { io, Socket } from 'socket.io-client';

const getSocketUrl = (): string => {
  if (import.meta.env.VITE_SOCKET_URL && !import.meta.env.VITE_SOCKET_URL.includes('localhost:5000')) {
    return import.meta.env.VITE_SOCKET_URL;
  }
  return window.location.origin;
};

export type SocketStatus = 'LIVE' | 'RECONNECTING' | 'OFFLINE';

let socket: Socket | null = null;
let statusChangeCallbacks: ((status: SocketStatus) => void)[] = [];

export const initSocketClient = (): Socket => {
  if (!socket) {
    const socketUrl = getSocketUrl();
    socket = io(socketUrl, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 2000,
      timeout: 5000
    });

    socket.on('connect', () => {
      console.log('⚡ Socket.IO connected to backend:', socket?.id);
      socket?.emit('subscribe:warehouse');
      notifyStatus('LIVE');
    });

    socket.on('disconnect', () => {
      console.warn('⚠️ Socket.IO disconnected');
      notifyStatus('OFFLINE');
    });

    socket.on('connect_error', (err) => {
      console.warn('⚠️ Socket.IO connection error:', err.message);
      notifyStatus('RECONNECTING');
    });

    socket.on('reconnect', () => {
      console.log('🔄 Socket.IO reconnected');
      notifyStatus('LIVE');
    });
  }

  return socket;
};

export const getSocket = (): Socket => {
  if (!socket) {
    return initSocketClient();
  }
  return socket;
};

export const onSocketStatusChange = (cb: (status: SocketStatus) => void): (() => void) => {
  statusChangeCallbacks.push(cb);
  return () => {
    statusChangeCallbacks = statusChangeCallbacks.filter((c) => c !== cb);
  };
};

const notifyStatus = (status: SocketStatus) => {
  statusChangeCallbacks.forEach((cb) => cb(status));
};
