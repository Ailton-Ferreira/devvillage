import { useEffect, useState } from "react";
import { zoneAt } from "../../../shared/map";
import { ACHIEVEMENTS } from "../achievements";
import type { PanelId, PositionInfo, Settings } from "../bus";
import { AvatarHead } from "./AvatarPreview";

interface Task {
  id: number;
  text: string;
  done: boolean;
}

const DEFAULT_TASKS: Task[] = [
  { id: 1, text: "App Web", done: true },
  { id: 2, text: "API REST", done: true },
  { id: 3, text: "Landing Page", done: false },
  { id: 4, text: "Mobile", done: false },
  { id: 5, text: "Game Jam", done: false },
];

function Projects() {
  const [tasks, setTasks] = useState<Task[]>(() => JSON.parse(localStorage.getItem("devvillage:tasks") ?? "null") ?? DEFAULT_TASKS);
  const [text, setText] = useState("");
  useEffect(() => localStorage.setItem("devvillage:tasks", JSON.stringify(tasks)), [tasks]);
  const done = tasks.filter((t) => t.done).length;
  return (
    <>
      <div className="progress">
        <div style={{ width: `${tasks.length ? (done / tasks.length) * 100 : 0}%` }} />
      </div>
      <p className="muted">
        {done} de {tasks.length} concluídos
      </p>
      <ul className="task-list">
        {tasks.map((t) => (
          <li key={t.id} className={t.done ? "done" : ""}>
            <label>
              <input type="checkbox" checked={t.done} onChange={() => setTasks(tasks.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)))} />
              <span>{t.text}</span>
            </label>
            <button className="icon-btn" onClick={() => setTasks(tasks.filter((x) => x.id !== t.id))} title="Remover">
              ✕
            </button>
          </li>
        ))}
      </ul>
      <form
        className="inline-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          setTasks([...tasks, { id: Date.now(), text: text.trim(), done: false }]);
          setText("");
        }}
      >
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Nova tarefa..." maxLength={60} />
        <button className="btn-small">Adicionar</button>
      </form>
    </>
  );
}

function Members({ positions }: { positions: PositionInfo[] }) {
  const sorted = [...positions].sort((a, b) => Number(b.isMe) - Number(a.isMe) || Number(!!a.bot) - Number(!!b.bot));
  return (
    <ul className="member-list">
      {sorted.map((p) => (
        <li key={p.id}>
          <AvatarHead avatar={p.avatar} size={36} />
          <div>
            <strong>
              {p.name} {p.isMe && <em>(você)</em>}
            </strong>
            <small>{p.role}</small>
          </div>
          <span className="member-zone">{zoneAt(p.x, p.y - 4)?.name ?? "Passeando"}</span>
        </li>
      ))}
    </ul>
  );
}

function Achievements({ unlocked }: { unlocked: string[] }) {
  return (
    <ul className="ach-list">
      {ACHIEVEMENTS.map((a) => {
        const ok = unlocked.includes(a.id);
        return (
          <li key={a.id} className={ok ? "ok" : ""}>
            <span className="ach-icon">{ok ? a.icon : "🔒"}</span>
            <div>
              <strong>{a.title}</strong>
              <small>{a.desc}</small>
            </div>
            {ok && <span className="ach-xp">+100 XP</span>}
          </li>
        );
      })}
    </ul>
  );
}

function SettingsPanel({ settings, onChange }: { settings: Settings; onChange: (s: Settings) => void }) {
  return (
    <div className="settings">
      <label className="toggle">
        <input type="checkbox" checked={settings.showNames} onChange={(e) => onChange({ ...settings, showNames: e.target.checked })} />
        Mostrar nomes acima dos avatares
      </label>
      <label className="toggle">
        <input type="checkbox" checked={settings.showBubbles} onChange={(e) => onChange({ ...settings, showBubbles: e.target.checked })} />
        Mostrar balões de fala
      </label>
      <h4>Controles</h4>
      <ul className="controls">
        <li>
          <kbd>W A S D</kbd> / <kbd>setas</kbd> andar
        </li>
        <li>
          <kbd>clique</kbd> ir até o local
        </li>
        <li>
          <kbd>E</kbd> / <kbd>espaço</kbd> interagir
        </li>
        <li>
          <kbd>Enter</kbd> conversar · <kbd>Esc</kbd> sair do chat
        </li>
        <li>
          <kbd>scroll</kbd> zoom
        </li>
      </ul>
    </div>
  );
}

const TITLES: Record<PanelId, string> = {
  members: "👥 Membros online",
  projects: "📋 Projetos & Tarefas",
  achievements: "🏆 Conquistas",
  settings: "⚙️ Configurações",
};

export function Panel(props: {
  id: PanelId;
  onClose: () => void;
  positions: PositionInfo[];
  unlocked: string[];
  settings: Settings;
  onSettings: (s: Settings) => void;
}) {
  return (
    <section className="floating panel">
      <header>
        <span>{TITLES[props.id]}</span>
        <button className="icon-btn" onClick={props.onClose}>
          ✕
        </button>
      </header>
      <div className="floating-body">
        {props.id === "projects" && <Projects />}
        {props.id === "members" && <Members positions={props.positions} />}
        {props.id === "achievements" && <Achievements unlocked={props.unlocked} />}
        {props.id === "settings" && <SettingsPanel settings={props.settings} onChange={props.onSettings} />}
      </div>
    </section>
  );
}
