import { useEffect, useRef, useState } from "react";
import type { ChatMessage } from "../../../shared/types";
import { bus } from "../bus";
import { AvatarHead } from "./AvatarPreview";

export function ChatPanel({ messages, myId, onSend, onClose }: { messages: ChatMessage[]; myId: string; onSend: (t: string) => void; onClose: () => void }) {
  const [text, setText] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  useEffect(() => bus.on("focusChat", () => inputRef.current?.focus()), []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const t = text.trim();
    if (t) onSend(t);
    setText("");
    inputRef.current?.blur();
  };

  return (
    <aside className="chat panel">
      <header>
        <span>💬 Chat Global</span>
        <button className="icon-btn" onClick={onClose} title="Fechar">
          ✕
        </button>
      </header>
      <div className="chat-list" ref={listRef}>
        {messages.length === 0 && <p className="muted center">Nenhuma mensagem ainda. Diga oi! 👋</p>}
        {messages.map((m) => (
          <div key={m.id} className={`chat-msg ${m.playerId === myId ? "mine" : ""}`}>
            <AvatarHead avatar={m.avatar} size={30} />
            <div>
              <div className="chat-meta">
                <strong>{m.name}</strong>
                <time>{new Date(m.at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</time>
              </div>
              <p>{m.text}</p>
            </div>
          </div>
        ))}
      </div>
      <form onSubmit={submit} className="chat-form">
        <input
          ref={inputRef}
          value={text}
          maxLength={200}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && inputRef.current?.blur()}
          placeholder="Digite uma mensagem... (Enter)"
        />
        <button className="send-btn">➤</button>
      </form>
    </aside>
  );
}
