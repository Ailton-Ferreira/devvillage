export interface Achievement {
  id: string;
  icon: string;
  title: string;
  desc: string;
}

export const ACHIEVEMENTS: Achievement[] = [
  { id: "first-steps", icon: "👣", title: "Primeiros passos", desc: "Entrou no DevVillage pela primeira vez" },
  { id: "chatter", icon: "💬", title: "Comunicador", desc: "Enviou uma mensagem no chat global" },
  { id: "team", icon: "🤝", title: "Trabalho em equipe", desc: "Visitou a Sala de Reunião" },
  { id: "student", icon: "📚", title: "Estudioso", desc: "Visitou a Sala de Estudos" },
  { id: "coffee", icon: "☕", title: "Movido a café", desc: "Tomou um café no Café Dev" },
  { id: "gamer", icon: "🎮", title: "Gamer", desc: "Jogou na Área de Jogos" },
  { id: "fisher", icon: "🎣", title: "Pescador", desc: "Pescou um peixe no lago" },
  { id: "rare-fish", icon: "✨", title: "Pescaria lendária", desc: "Pescou um peixe raro" },
  { id: "explorer", icon: "🧭", title: "Explorador", desc: "Visitou todas as áreas da vila" },
];

const KEY = "devvillage:achievements";

export function loadUnlocked(): string[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}

export function saveUnlocked(ids: string[]) {
  localStorage.setItem(KEY, JSON.stringify(ids));
}

export const XP_PER_ACHIEVEMENT = 100;
export const levelFor = (xp: number) => 1 + Math.floor(xp / 250);
