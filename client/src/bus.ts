import type { Zone } from "../../shared/map";
import type { AvatarId } from "../../shared/types";

export interface PositionInfo {
  id: string;
  name: string;
  role: string;
  avatar: AvatarId;
  x: number;
  y: number;
  isMe: boolean;
  bot?: boolean;
}

export interface Settings {
  showNames: boolean;
  showBubbles: boolean;
}

export type PanelId = "members" | "projects" | "achievements" | "settings";

export interface BusEvents {
  zone: Zone | undefined;
  positions: PositionInfo[];
  hint: string | null;
  toast: string;
  achievement: string;
  openPanel: PanelId;
  settings: Settings;
  focusChat: void;
}

type Handler<K extends keyof BusEvents> = (payload: BusEvents[K]) => void;

class Bus {
  private handlers: { [K in keyof BusEvents]?: Set<Handler<K>> } = {};

  on<K extends keyof BusEvents>(event: K, fn: Handler<K>) {
    (this.handlers[event] ??= new Set() as never).add(fn);
    return () => this.off(event, fn);
  }

  off<K extends keyof BusEvents>(event: K, fn: Handler<K>) {
    this.handlers[event]?.delete(fn);
  }

  emit<K extends keyof BusEvents>(event: K, payload: BusEvents[K]) {
    this.handlers[event]?.forEach((fn) => fn(payload));
  }
}

export const bus = new Bus();
