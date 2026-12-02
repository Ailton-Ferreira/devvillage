import { io, type Socket } from "socket.io-client";
import type { ClientToServerEvents, ServerToClientEvents } from "../../shared/types";

export type GameSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

export function connect(): GameSocket {
  const url = import.meta.env.VITE_SERVER_URL ?? undefined;
  return url ? io(url) : io();
}
