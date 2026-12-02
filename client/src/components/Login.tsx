import { useState } from "react";
import { AVATARS, type AvatarId, type JoinPayload } from "../../../shared/types";
import { AvatarPreview } from "./AvatarPreview";

const ROLES = ["Desenvolvedor Full Stack", "Frontend Dev", "Backend Dev", "Mobile Dev", "DevOps", "UX Designer", "Game Dev", "Data Engineer", "Estudante"];
const LABELS: Record<AvatarId, string> = {
  "girl-pink": "Rosa",
  "girl-cyan": "Ciano",
  "girl-purple": "Roxo",
  "boy-green": "Verde",
  "boy-red": "Vinho",
  "boy-blue": "Azul",
};

export function Login({ onJoin, connecting }: { onJoin: (p: JoinPayload) => void; connecting: boolean }) {
  const saved = JSON.parse(localStorage.getItem("devvillage:profile") ?? "{}") as Partial<JoinPayload>;
  const [name, setName] = useState(saved.name ?? "");
  const [role, setRole] = useState(saved.role ?? ROLES[0]);
  const [avatar, setAvatar] = useState<AvatarId>(saved.avatar ?? "boy-green");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const p = { name: name.trim() || "Dev", role, avatar };
    localStorage.setItem("devvillage:profile", JSON.stringify(p));
    onJoin(p);
  };

  return (
    <div className="login">
      <div className="login-stars" />
      <form className="login-card" onSubmit={submit}>
        <div className="brand big">
          <span className="brand-icon">⌂</span>
          <div>
            <h1>
              Dev<span>Village</span>
            </h1>
            <p>Conecte · Desenvolva · Evolua</p>
          </div>
        </div>
        <p className="login-sub">Escritório virtual para programadores. Trabalhe, colabore e socialize em um mundo pixel art multiplayer.</p>

        <div className="login-grid">
          <div className="login-preview">
            <AvatarPreview avatar={avatar} scale={2.4} />
            <strong>{name || "Seu nome"}</strong>
            <small>{role}</small>
          </div>
          <div className="login-fields">
            <label>
              Nome de usuário
              <input value={name} maxLength={16} onChange={(e) => setName(e.target.value)} placeholder="ex: AiltonTech" autoFocus />
            </label>
            <label>
              Cargo
              <select value={role} onChange={(e) => setRole(e.target.value)}>
                {ROLES.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </label>
            <span className="field-label">Escolha seu avatar</span>
            <div className="avatar-grid">
              {AVATARS.map((a) => (
                <button type="button" key={a} className={`avatar-option ${a === avatar ? "active" : ""}`} onClick={() => setAvatar(a)} title={LABELS[a]}>
                  <AvatarPreview avatar={a} scale={0.9} walking={a === avatar} />
                </button>
              ))}
            </div>
          </div>
        </div>
        <button className="btn-primary" disabled={connecting}>
          {connecting ? "Conectando..." : "Entrar no DevVillage"}
        </button>
        <p className="login-help">WASD / setas para andar · clique para ir até um lugar · E para interagir · Enter para conversar</p>
      </form>
    </div>
  );
}
