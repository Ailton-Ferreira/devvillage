import type { PanelId } from "../bus";

export type NavId = "home" | PanelId | "chat";

const ITEMS: { id: NavId; icon: string; label: string }[] = [
  { id: "home", icon: "🏠", label: "Escritório" },
  { id: "members", icon: "👥", label: "Membros" },
  { id: "projects", icon: "📋", label: "Projetos" },
  { id: "chat", icon: "💬", label: "Chat" },
  { id: "achievements", icon: "🏆", label: "Conquistas" },
  { id: "settings", icon: "⚙️", label: "Configurações" },
];

export function Sidebar({ active, chatOpen, onSelect, onLogout }: { active: NavId; chatOpen: boolean; onSelect: (id: NavId) => void; onLogout: () => void }) {
  return (
    <nav className="sidebar panel">
      {ITEMS.map((it) => (
        <button key={it.id} className={`nav-item ${active === it.id || (it.id === "chat" && chatOpen) ? "active" : ""}`} onClick={() => onSelect(it.id)}>
          <span className="nav-icon">{it.icon}</span>
          <span>{it.label}</span>
        </button>
      ))}
      <button className="nav-item" onClick={onLogout}>
        <span className="nav-icon">🚪</span>
        <span>Sair</span>
      </button>
    </nav>
  );
}
