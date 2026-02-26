import { io, type Socket } from "socket.io-client";
import { API_URL } from "./api";

let socket: Socket | null = null;

/**
 * Returns a singleton Socket.IO client instance.
 * Always returns a Socket (never null) after initialization.
 */
export function getSocket(): Socket {
  if (socket) return socket;

  socket = io(API_URL, {
    withCredentials: true, // send cookies
    transports: ["websocket", "polling"],
  });

  return socket;
}

/**
 * Optional helper for dev / hot reload scenarios.
 * Disconnects and clears the singleton instance.
 */
export function resetSocket() {
  if (!socket) return;
  socket.disconnect();
  socket = null;
}
