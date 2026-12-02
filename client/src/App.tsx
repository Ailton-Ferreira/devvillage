import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type Phaser from "phaser";
import { buildMap, type Zone, type ZoneId } from "../../shared/map";
import type { ChatMessage, JoinPayload, PlayerState } from "../../shared/types";
import { ACHIEVEMENTS, levelFor, loadUnlocked, saveUnlocked, XP_PER_ACHIEVEMENT } from "./achievements";
import { bus, type PanelId, type PositionInfo, type Settings } from "./bus";
import { AvatarHead } from "./components/AvatarPreview";
import { ChatPanel } from "./components/ChatPanel";
import { Login } from "./components/Login";
import { Minimap } from "./components/Minimap";
import { Panel } from "./components/Panels";
import { Sidebar, type NavId } from "./components/Sidebar";
import { startGame } from "./game/startGame";
import { connect, type GameSocket } from "./net";

interface Toast {
  id: number;
  text: string;
}

const ZONE_ACH: Partial<Record<ZoneId, string>> = { meeting: "team", study: "student" };

export default function App() {
  const map = useMemo(() => buildMap(), []);
  const [me, setMe] = useState<PlayerState | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [positions, setPositions] = useState<PositionInfo[]>([]);
  const [zone, setZone] = useState<Zone | undefined>();
  const [hint, setHint] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [panel, setPanel] = useState<PanelId | null>(null);
  const [chatOpen, setChatOpen] = useState(true);
  const [unlocked, setUnlocked] = useState<string[]>(loadUnlocked);
  const [settings, setSettings] = useState<Settings>({ showNames: true, showBubbles: true });
  const [connected, setConnected] = useState(true);
  const visited = useRef(new Set<ZoneId>());
  const socketRef = useRef<GameSocket | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const hostRef = useRef<HTMLDivElement>(null);

  const toast = useCallback((text: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-3), { id, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);

  const unlockedRef = useRef(unlocked);
  const unlock = useCallback(
    (id: string) => {
      if (unlockedRef.current.includes(id)) return;
      const next = [...unlockedRef.current, id];
      unlockedRef.current = next;
      saveUnlocked(next);
      setUnlocked(next);
      const a = ACHIEVEMENTS.find((x) => x.id === id);
      if (a) toast(`🏆 Conquista desbloqueada: ${a.title} (+${XP_PER_ACHIEVEMENT} XP)`);
    },
    [toast],
  );

  useEffect(() => {
    const offs = [
      bus.on("positions", setPositions),
      bus.on("hint", setHint),
      bus.on("toast", toast),
      bus.on("achievement", unlock),
      bus.on("openPanel", (p) => setPanel(p)),
      bus.on("zone", (z) => {
        setZone(z);
        if (!z) return;
        visited.current.add(z.id);
        const ach = ZONE_ACH[z.id];
        if (ach) unlock(ach);
        if (visited.current.size >= map.zones.length) unlock("explorer");
      }),
    ];
    return () => offs.forEach((o) => o());
  }, [toast, unlock, map]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = document.activeElement?.tagName === "INPUT";
      if (e.key === "Enter" && !typing && me) {
        e.preventDefault();
        setChatOpen(true);
        bus.emit("focusChat", undefined);
        setTimeout(() => bus.emit("focusChat", undefined), 0);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [me]);

  const join = (p: JoinPayload) => {
    setConnecting(true);
    const socket = connect();
    socketRef.current = socket;
    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));
    socket.on("chat", (m) => setMessages((cur) => [...cur.slice(-99), m]));
    socket.once("welcome", ({ you, players, history }) => {
      setMessages(history);
      setMe(you);
      setConnecting(false);
      requestAnimationFrame(() => {
        if (hostRef.current) gameRef.current = startGame(hostRef.current, { socket, you, players });
      });
      unlock("first-steps");
      toast(`Bem-vindo(a) ao DevVillage, ${you.name}! 🚀`);
    });
    socket.emit("join", p);
  };

  const logout = () => {
    gameRef.current?.destroy(true);
    gameRef.current = null;
    socketRef.current?.disconnect();
    socketRef.current = null;
    setMe(null);
    setMessages([]);
    setPositions([]);
    setPanel(null);
  };

  const send = (t: string) => {
    socketRef.current?.emit("chat", t);
    unlock("chatter");
  };

  const onNav = (id: NavId) => {
    if (id === "home") setPanel(null);
    else if (id === "chat") setChatOpen((v) => !v);
    else setPanel((cur) => (cur === id ? null : id));
  };

  const updateSettings = (s: Settings) => {
    setSettings(s);
    bus.emit("settings", s);
  };

  const xp = unlocked.length * XP_PER_ACHIEVEMENT;
  const level = levelFor(xp);
  const online = positions.length;

  return (
    <div className="app">
      <div className="game-host" ref={hostRef} />
      {!me && <Login onJoin={join} connecting={connecting} />}
      {me && (
        <>
          <div className="top-left">
            <div className="brand panel">
              <span className="brand-icon">⌂</span>
              <div>
                <h1>
                  Dev<span>Village</span>
                </h1>
                <p>Conecte · Desenvolva · Evolua</p>
              </div>
            </div>
            <div className="profile panel">
              <AvatarHead avatar={me.avatar} size={44} />
              <div>
                <strong>{me.name}</strong>
                <small>
                  <span className={`dot ${connected ? "green" : "red"}`} /> {connected ? "Online" : "Reconectando..."}
                </small>
                <small className="role">{me.role}</small>
              </div>
              <div className="level" title={`${xp} XP`}>
                <span>Nv</span>
                {level}
              </div>
            </div>
            <Sidebar active={panel ?? "home"} chatOpen={chatOpen} onSelect={onNav} onLogout={logout} />
          </div>

          <div className="top-center panel">
            <span className="dot green" /> {online} online
            <div className="heads">
              {positions.slice(0, 7).map((p) => (
                <AvatarHead key={p.id} avatar={p.avatar} size={26} />
              ))}
            </div>
          </div>

          {zone && (
            <div className="zone-badge" style={{ borderColor: zone.color }}>
              📍 {zone.name}
            </div>
          )}
          {hint && <div className="hint">{hint}</div>}

          {chatOpen && <ChatPanel messages={messages} myId={me.id} onSend={send} onClose={() => setChatOpen(false)} />}
          {panel && <Panel id={panel} onClose={() => setPanel(null)} positions={positions} unlocked={unlocked} settings={settings} onSettings={updateSettings} />}
          <Minimap map={map} positions={positions} online={online} />

          <div className="toasts">
            {toasts.map((t) => (
              <div key={t.id} className="toast">
                {t.text}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
