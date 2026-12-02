import { buildMap, findPath, TILE, ZONES, type ZoneId } from "../../shared/map.js";
import type { AvatarId, PlayerState } from "../../shared/types.js";

interface BotDef {
  name: string;
  role: string;
  avatar: AvatarId;
  zone: ZoneId;
  lines: string[];
  idle?: boolean;
}

const BOT_DEFS: BotDef[] = [
  { name: "LucasDev", role: "Tech Lead", avatar: "boy-blue", zone: "meeting", lines: ["Vamos revisar o PR hoje?", "Bora reunir a galera na sala de reunião?", "Sprint planning às 15h!"] },
  { name: "AnaCode", role: "Frontend Dev", avatar: "girl-pink", zone: "meeting", lines: ["Bora pro deploy? 🚀", "Vou chegar em 5 min!", "Boa ideia!"] },
  { name: "RafaJS", role: "Backend Dev", avatar: "boy-green", zone: "study", lines: ["Mais um commit! 💻", "Alguém sabe resolver esse erro?", "Show! 👍"] },
  { name: "CarolBR", role: "Data Engineer", avatar: "girl-purple", zone: "study", lines: ["Foco, disciplina, resultados.", "Estudando TypeScript hoje 📚"] },
  { name: "JuliaDev", role: "UX Designer", avatar: "girl-cyan", zone: "cafe", lines: ["Tem café novo na cafeteria! ☕", "Café + código = produtividade!"] },
  { name: "MarcosBR", role: "DevOps", avatar: "boy-red", zone: "lake", lines: ["Alguém pesca comigo? 🎣", "Pesca é vida!"], idle: true },
  { name: "TataDev", role: "Game Dev", avatar: "girl-pink", zone: "games", lines: ["Hoje tem jogatina à noite! 🎮", "Que tal uma partida?"] },
  { name: "PedroCode", role: "Mobile Dev", avatar: "boy-green", zone: "plaza", lines: ["Alguém pra codar junto?", "Bora codar! 🚀", "Ótimo lugar para programar!"] },
];

interface Bot {
  state: PlayerState;
  def: BotDef;
  path: { x: number; y: number }[];
  waitUntil: number;
  nextLineAt: number;
}

const SPEED = 70;

export class BotManager {
  private map = buildMap();
  bots: Bot[] = [];

  constructor() {
    const now = Date.now();
    BOT_DEFS.forEach((def, i) => {
      const start = def.idle ? { x: 12, y: 35 } : this.randomTile(def.zone);
      this.bots.push({
        def,
        path: [],
        waitUntil: now + Math.random() * 4000,
        nextLineAt: now + 8000 + i * 7000 + Math.random() * 20000,
        state: {
          id: `bot-${i}`,
          name: def.name,
          role: def.role,
          avatar: def.avatar,
          x: start.x * TILE + TILE / 2,
          y: start.y * TILE + TILE / 2,
          flip: false,
          moving: false,
          bot: true,
        },
      });
    });
  }

  private randomTile(zoneId: ZoneId) {
    const z = ZONES.find((zz) => zz.id === zoneId)!;
    for (let k = 0; k < 200; k++) {
      const x = z.x + Math.floor(Math.random() * z.w);
      const y = z.y + Math.floor(Math.random() * z.h);
      if (!this.map.solid[y][x]) return { x, y };
    }
    return { x: 31, y: 26 };
  }

  tick(dt: number, onMove: (s: PlayerState) => void, onSay: (s: PlayerState, text: string) => void) {
    const now = Date.now();
    for (const b of this.bots) {
      const s = b.state;
      if (now >= b.nextLineAt) {
        b.nextLineAt = now + 45000 + Math.random() * 60000;
        onSay(s, b.def.lines[Math.floor(Math.random() * b.def.lines.length)]);
      }
      if (b.def.idle) continue;
      if (!b.path.length) {
        if (s.moving) {
          s.moving = false;
          onMove(s);
        }
        if (now < b.waitUntil) continue;
        const from = { x: Math.floor(s.x / TILE), y: Math.floor(s.y / TILE) };
        const p = findPath(this.map, from, this.randomTile(b.def.zone));
        b.path = p ? p.slice(1) : [];
        b.waitUntil = now + 3000 + Math.random() * 7000;
        continue;
      }
      const target = b.path[0];
      const tx = target.x * TILE + TILE / 2;
      const ty = target.y * TILE + TILE / 2;
      const dx = tx - s.x;
      const dy = ty - s.y;
      const dist = Math.hypot(dx, dy);
      const step = SPEED * dt;
      if (dist <= step) {
        s.x = tx;
        s.y = ty;
        b.path.shift();
      } else {
        s.x += (dx / dist) * step;
        s.y += (dy / dist) * step;
      }
      if (Math.abs(dx) > 1) s.flip = dx < 0;
      s.moving = true;
      onMove(s);
    }
  }
}
