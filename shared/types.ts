export type AvatarId =
  | "girl-pink"
  | "girl-cyan"
  | "girl-purple"
  | "boy-green"
  | "boy-red"
  | "boy-blue";

export const AVATARS: AvatarId[] = [
  "girl-pink",
  "girl-cyan",
  "girl-purple",
  "boy-green",
  "boy-red",
  "boy-blue",
];

export interface PlayerState {
  id: string;
  name: string;
  role: string;
  avatar: AvatarId;
  x: number;
  y: number;
  flip: boolean;
  moving: boolean;
  bot?: boolean;
}

export interface ChatMessage {
  id: string;
  playerId: string;
  name: string;
  avatar: AvatarId;
  text: string;
  at: number;
}

export interface JoinPayload {
  name: string;
  role: string;
  avatar: AvatarId;
}

export interface MovePayload {
  x: number;
  y: number;
  flip: boolean;
  moving: boolean;
}

export interface ServerToClientEvents {
  welcome: (data: { you: PlayerState; players: PlayerState[]; history: ChatMessage[] }) => void;
  playerJoined: (p: PlayerState) => void;
  playerLeft: (id: string) => void;
  playerMoved: (p: Pick<PlayerState, "id" | "x" | "y" | "flip" | "moving">) => void;
  chat: (m: ChatMessage) => void;
}

export interface ClientToServerEvents {
  join: (p: JoinPayload) => void;
  move: (p: MovePayload) => void;
  chat: (text: string) => void;
}
