import express from "express";
import { createServer } from "node:http";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Server } from "socket.io";
import { buildMap } from "../../shared/map.js";
import { AVATARS, type ChatMessage, type ClientToServerEvents, type PlayerState, type ServerToClientEvents } from "../../shared/types.js";
import { BotManager } from "./bots.js";

const PORT = Number(process.env.PORT ?? 3000);
const ENABLE_BOTS = process.env.BOTS !== "off";
const app = express();
const http = createServer(app);
const io = new Server<ClientToServerEvents, ServerToClientEvents>(http, { cors: { origin: "*" } });

const map = buildMap();
const players = new Map<string, PlayerState>();
const history: ChatMessage[] = [];
const bots = ENABLE_BOTS ? new BotManager() : null;
let msgSeq = 0;

function pushChat(p: PlayerState, text: string) {
  const msg: ChatMessage = { id: `${Date.now()}-${msgSeq++}`, playerId: p.id, name: p.name, avatar: p.avatar, text, at: Date.now() };
  history.push(msg);
  if (history.length > 50) history.shift();
  io.emit("chat", msg);
}

const clean = (s: unknown, max: number) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, max);

io.on("connection", (socket) => {
  let me: PlayerState | null = null;

  socket.on("join", (data) => {
    if (me) return;
    const name = clean(data?.name, 16) || `Dev${Math.floor(Math.random() * 1000)}`;
    me = {
      id: socket.id,
      name,
      role: clean(data?.role, 24) || "Desenvolvedor",
      avatar: AVATARS.includes(data?.avatar) ? data.avatar : "boy-green",
      x: map.spawn.x + (Math.random() * 64 - 32),
      y: map.spawn.y,
      flip: false,
      moving: false,
    };
    players.set(socket.id, me);
    const all = [...players.values(), ...(bots?.bots.map((b) => b.state) ?? [])].filter((p) => p.id !== socket.id);
    socket.emit("welcome", { you: me, players: all, history });
    socket.broadcast.emit("playerJoined", me);
  });

  socket.on("move", (m) => {
    if (!me || typeof m?.x !== "number" || typeof m?.y !== "number") return;
    me.x = m.x;
    me.y = m.y;
    me.flip = !!m.flip;
    me.moving = !!m.moving;
    socket.broadcast.volatile.emit("playerMoved", { id: me.id, x: me.x, y: me.y, flip: me.flip, moving: me.moving });
  });

  socket.on("chat", (text) => {
    if (!me) return;
    const t = clean(text, 200);
    if (t) pushChat(me, t);
  });

  socket.on("disconnect", () => {
    if (!me) return;
    players.delete(socket.id);
    io.emit("playerLeft", socket.id);
  });
});

if (bots) {
  const TICK = 100;
  setInterval(() => {
    bots.tick(
      TICK / 1000,
      (s) => io.volatile.emit("playerMoved", { id: s.id, x: s.x, y: s.y, flip: s.flip, moving: s.moving }),
      (s, text) => pushChat(s, text),
    );
  }, TICK);
}

app.get("/api/health", (_req, res) => res.json({ ok: true, online: players.size }));

const here = path.dirname(fileURLToPath(import.meta.url));
const clientDist = [path.resolve(here, "../../client/dist"), path.resolve(here, "../../../../client/dist")].find((p) => existsSync(p));
if (clientDist) {
  app.use(express.static(clientDist));
  app.get("*", (_req, res) => res.sendFile(path.join(clientDist, "index.html")));
}

http.listen(PORT, () => console.log(`DevVillage server em http://localhost:${PORT}`));
