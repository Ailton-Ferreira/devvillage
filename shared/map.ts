export const TILE = 32;
export const MAP_W = 64;
export const MAP_H = 44;

export enum T {
  Grass,
  Path,
  Wood,
  Carpet,
  Cafe,
  Study,
  Games,
  Water,
  Wall,
  Dock,
  Plaza,
  Dirt,
}

export type ObjKind =
  | "tree"
  | "pine"
  | "bush"
  | "flowers"
  | "lamp"
  | "bench"
  | "fountain"
  | "campfire"
  | "log"
  | "meetingTable"
  | "chair"
  | "whiteboard"
  | "tv"
  | "plant"
  | "desk"
  | "bookshelf"
  | "poster"
  | "counter"
  | "coffeeMachine"
  | "cafeTable"
  | "vending"
  | "awning"
  | "arcade"
  | "poolTable"
  | "sofa"
  | "neon"
  | "signpost"
  | "projectBoard"
  | "lily"
  | "rock"
  | "sign";

export interface MapObject {
  kind: ObjKind;
  x: number;
  y: number;
  w: number;
  h: number;
  collide: boolean;
  label?: string;
  flat?: boolean;
}

export type ZoneId = "meeting" | "study" | "cafe" | "games" | "lake" | "plaza";

export interface Zone {
  id: ZoneId;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
}

export interface VillageMap {
  ground: T[][];
  objects: MapObject[];
  zones: Zone[];
  solid: boolean[][];
  spawn: { x: number; y: number };
  fishingSpots: { x: number; y: number }[];
}

export const ZONES: Zone[] = [
  { id: "meeting", name: "Sala de Reunião", x: 4, y: 3, w: 17, h: 11, color: "#4f8cff" },
  { id: "study", name: "Sala de Estudos", x: 40, y: 3, w: 19, h: 11, color: "#38d39f" },
  { id: "cafe", name: "Café Dev", x: 3, y: 18, w: 15, h: 11, color: "#ff9f43" },
  { id: "games", name: "Área de Jogos", x: 42, y: 27, w: 18, h: 12, color: "#d35bff" },
  { id: "lake", name: "Lago de Pesca", x: 2, y: 30, w: 22, h: 12, color: "#3ec5ff" },
  { id: "plaza", name: "Praça Central", x: 25, y: 16, w: 13, h: 13, color: "#ffd166" },
];

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function buildMap(): VillageMap {
  const ground: T[][] = Array.from({ length: MAP_H }, () => Array<T>(MAP_W).fill(T.Grass));
  const objects: MapObject[] = [];
  const set = (x: number, y: number, t: T) => {
    if (x >= 0 && y >= 0 && x < MAP_W && y < MAP_H) ground[y][x] = t;
  };
  const rect = (x: number, y: number, w: number, h: number, t: T) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) set(i, j, t);
  };
  const add = (kind: ObjKind, x: number, y: number, w = 1, h = 1, collide = true, extra: Partial<MapObject> = {}) =>
    objects.push({ kind, x, y, w, h, collide, ...extra });

  const building = (x: number, y: number, w: number, h: number, floor: T) => {
    rect(x, y, w, h, T.Wall);
    rect(x + 1, y + 1, w - 2, h - 2, floor);
  };

  // Caminhos
  rect(2, 15, 60, 2, T.Path);
  rect(30, 17, 3, 21, T.Path);
  rect(18, 22, 8, 3, T.Path);
  rect(11, 13, 3, 2, T.Path);
  rect(48, 13, 3, 2, T.Path);
  rect(49, 17, 3, 10, T.Path);
  rect(37, 21, 12, 2, T.Path);
  rect(22, 35, 9, 2, T.Path);

  // Praça central
  for (let j = -6; j <= 6; j++)
    for (let i = -6; i <= 6; i++) if (i * i + j * j <= 38) set(31 + i, 22 + j, T.Plaza);

  // Fogueira
  for (let j = -3; j <= 3; j++)
    for (let i = -3; i <= 3; i++) if (i * i + j * j <= 10) set(37 + i, 33 + j, T.Dirt);

  // Lago
  for (let j = 30; j <= 41; j++)
    for (let i = 2; i <= 24; i++) {
      const dx = (i - 13) / 10.5;
      const dy = (j - 36) / 5.2;
      if (dx * dx + dy * dy <= 1) set(i, j, T.Water);
    }
  rect(12, 35, 11, 2, T.Dock);

  // Prédios
  building(4, 3, 17, 11, T.Carpet);
  rect(11, 13, 3, 1, T.Carpet);
  building(40, 3, 19, 11, T.Study);
  rect(48, 13, 3, 1, T.Study);
  building(3, 18, 15, 11, T.Cafe);
  rect(17, 22, 1, 3, T.Cafe);
  building(42, 27, 18, 12, T.Games);
  rect(49, 27, 3, 1, T.Games);

  // Sala de Reunião
  add("whiteboard", 6, 3, 3, 1, true, { label: "Sprint" });
  add("tv", 15, 3, 3, 1, true);
  add("meetingTable", 8, 7, 9, 2, true);
  for (let i = 9; i <= 15; i += 2) {
    add("chair", i, 6, 1, 1, false);
    add("chair", i, 9, 1, 1, false);
  }
  add("plant", 5, 4);
  add("plant", 19, 4);
  add("plant", 5, 12);
  add("plant", 19, 12);

  // Sala de Estudos
  add("poster", 41, 3, 3, 1, true, { label: "FOCO" });
  for (const dy of [6, 10])
    for (const dx of [42, 46, 50]) {
      add("desk", dx, dy, 3, 1, true);
      add("chair", dx + 1, dy + 1, 1, 1, false);
    }
  add("bookshelf", 55, 4, 3, 1, true);
  add("bookshelf", 55, 7, 3, 1, true);
  add("bookshelf", 55, 10, 3, 1, true);
  add("plant", 41, 12);
  add("plant", 54, 12);

  // Café Dev
  add("awning", 3, 17, 15, 1, false, { label: "Café Dev" });
  add("counter", 4, 20, 7, 1, true);
  add("coffeeMachine", 5, 20, 1, 1, true);
  add("vending", 15, 19, 1, 1, true);
  for (const [tx, ty] of [
    [6, 23],
    [11, 23],
    [6, 26],
    [11, 26],
  ]) {
    add("cafeTable", tx, ty, 2, 1, true);
    add("chair", tx - 1, ty, 1, 1, false);
    add("chair", tx + 2, ty, 1, 1, false);
  }
  add("plant", 4, 27);
  add("plant", 16, 27);

  // Área de Jogos
  add("neon", 43, 27, 4, 1, false, { label: "GAMES" });
  add("arcade", 43, 29);
  add("arcade", 45, 29);
  add("arcade", 56, 29);
  add("arcade", 58, 29);
  add("poolTable", 48, 32, 4, 2, true);
  add("sofa", 52, 36, 4, 1, true);
  add("tv", 53, 34, 2, 1, true);
  add("plant", 43, 37);
  add("plant", 58, 37);

  // Praça
  add("fountain", 30, 21, 3, 2, true);
  add("bench", 26, 19, 2, 1, true);
  add("bench", 35, 19, 2, 1, true);
  add("bench", 26, 25, 2, 1, true);
  add("bench", 35, 25, 2, 1, true);
  add("signpost", 34, 14, 1, 1, true);
  add("projectBoard", 22, 18, 2, 1, true);

  // Fogueira
  add("campfire", 37, 33, 1, 1, true);
  add("log", 35, 31, 2, 1, true);
  add("log", 38, 35, 2, 1, true);
  add("log", 34, 34, 1, 1, true);

  // Lago
  add("lily", 6, 33, 1, 1, false, { flat: true });
  add("lily", 9, 38, 1, 1, false, { flat: true });
  add("lily", 17, 39, 1, 1, false, { flat: true });
  add("lily", 19, 32, 1, 1, false, { flat: true });
  add("sign", 23, 34, 1, 1, true, { label: "Pesca" });

  // Postes de luz
  for (const lx of [8, 16, 24, 38, 46, 56]) add("lamp", lx, 14);
  for (const ly of [28, 33]) {
    add("lamp", 29, ly);
    add("lamp", 33, ly);
  }
  add("lamp", 19, 21);
  add("lamp", 45, 20);

  const solid: boolean[][] = Array.from({ length: MAP_H }, (_, y) =>
    Array.from({ length: MAP_W }, (_, x) => ground[y][x] === T.Wall || ground[y][x] === T.Water),
  );
  const occupied = (x: number, y: number, w: number, h: number) => {
    for (let j = y - 1; j <= y + h; j++)
      for (let i = x - 1; i <= x + w; i++) {
        if (i < 0 || j < 0 || i >= MAP_W || j >= MAP_H) return true;
        if (ground[j][i] !== T.Grass) return true;
        if (objects.some((o) => i >= o.x && i < o.x + o.w && j >= o.y - 1 && j < o.y + o.h)) return true;
      }
    return false;
  };

  // Árvores nas bordas
  const r = rng(42);
  for (let x = 0; x < MAP_W; x += 2) {
    add(r() > 0.5 ? "tree" : "pine", x, 0, 1, 1, true);
    add(r() > 0.5 ? "tree" : "pine", x + (r() > 0.5 ? 1 : 0), MAP_H - 1, 1, 1, true);
  }
  for (let y = 2; y < MAP_H - 1; y += 2) {
    add(r() > 0.5 ? "tree" : "pine", 0, y, 1, 1, true);
    add(r() > 0.5 ? "tree" : "pine", MAP_W - 1, y, 1, 1, true);
  }
  for (let y = 0; y < MAP_H; y++) {
    solid[y][0] = true;
    solid[y][MAP_W - 1] = true;
  }
  for (let x = 0; x < MAP_W; x++) {
    solid[0][x] = true;
    solid[MAP_H - 1][x] = true;
  }

  // Vegetação espalhada
  for (let k = 0; k < 900; k++) {
    const x = 1 + Math.floor(r() * (MAP_W - 2));
    const y = 1 + Math.floor(r() * (MAP_H - 2));
    const roll = r();
    if (roll < 0.35) {
      if (!occupied(x, y, 1, 1)) add(r() > 0.4 ? "tree" : "pine", x, y);
    } else if (roll < 0.55) {
      if (!occupied(x, y, 1, 1)) add("bush", x, y, 1, 1, false);
    } else if (roll < 0.75) {
      if (ground[y][x] === T.Grass && !objects.some((o) => o.x === x && o.y === y)) add("flowers", x, y, 1, 1, false, { flat: true });
    } else if (roll < 0.8) {
      if (!occupied(x, y, 1, 1)) add("rock", x, y, 1, 1, true);
    }
  }

  for (const o of objects)
    if (o.collide)
      for (let j = o.y; j < o.y + o.h; j++) for (let i = o.x; i < o.x + o.w; i++) if (solid[j]?.[i] !== undefined) solid[j][i] = true;

  const fishingSpots = [
    { x: 12, y: 35 },
    { x: 12, y: 36 },
    { x: 13, y: 35 },
    { x: 13, y: 36 },
  ];

  return { ground, objects, zones: ZONES, solid, spawn: { x: 31 * TILE + 16, y: 26 * TILE + 16 }, fishingSpots };
}

export function zoneAt(px: number, py: number): Zone | undefined {
  const tx = Math.floor(px / TILE);
  const ty = Math.floor(py / TILE);
  return ZONES.find((z) => tx >= z.x && tx < z.x + z.w && ty >= z.y && ty < z.y + z.h);
}

export function isBlocked(map: VillageMap, px: number, py: number): boolean {
  const tx = Math.floor(px / TILE);
  const ty = Math.floor(py / TILE);
  if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) return true;
  return map.solid[ty][tx];
}

export function findPath(map: VillageMap, from: { x: number; y: number }, to: { x: number; y: number }) {
  const key = (x: number, y: number) => y * MAP_W + x;
  const prev = new Map<number, number>();
  const q: [number, number][] = [[from.x, from.y]];
  prev.set(key(from.x, from.y), -1);
  while (q.length) {
    const [x, y] = q.shift()!;
    if (x === to.x && y === to.y) break;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= MAP_W || ny >= MAP_H || map.solid[ny][nx]) continue;
      const k = key(nx, ny);
      if (prev.has(k)) continue;
      prev.set(k, key(x, y));
      q.push([nx, ny]);
    }
  }
  if (!prev.has(key(to.x, to.y))) return null;
  const path: { x: number; y: number }[] = [];
  let k = key(to.x, to.y);
  while (k !== -1) {
    path.unshift({ x: k % MAP_W, y: Math.floor(k / MAP_W) });
    k = prev.get(k)!;
  }
  return path;
}
