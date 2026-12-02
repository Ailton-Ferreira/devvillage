import Phaser from "phaser";
import { T, TILE, type MapObject } from "../../../shared/map";

type Ctx = CanvasRenderingContext2D;

const VARIANTS = 4;
const TILE_TYPES = 12;

function canvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function px(ctx: Ctx, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function rand(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 10000) / 10000;
  };
}

function speckle(ctx: Ctx, ox: number, oy: number, colors: string[], n: number, seed: number, size = 2) {
  const r = rand(seed);
  for (let i = 0; i < n; i++) px(ctx, ox + Math.floor(r() * (TILE - size)), oy + Math.floor(r() * (TILE - size)), size, size, colors[Math.floor(r() * colors.length)]);
}

function drawTile(ctx: Ctx, t: T, v: number, ox: number, oy: number) {
  const seed = t * 97 + v * 13 + 7;
  const r = rand(seed);
  switch (t) {
    case T.Grass: {
      px(ctx, ox, oy, TILE, TILE, v % 2 ? "#3b7337" : "#3f7a3a");
      speckle(ctx, ox, oy, ["#356b31", "#4a8a42", "#33652f"], 22, seed);
      for (let i = 0; i < 4; i++) {
        const x = ox + 2 + Math.floor(r() * 26);
        const y = oy + 4 + Math.floor(r() * 24);
        px(ctx, x, y, 1, 3, "#5a9c4e");
        px(ctx, x + 2, y + 1, 1, 2, "#5a9c4e");
      }
      break;
    }
    case T.Path: {
      px(ctx, ox, oy, TILE, TILE, "#6e645a");
      const stones = [
        [1, 1, 14, 9],
        [17, 1, 14, 9],
        [1, 12, 9, 8],
        [12, 12, 19, 8],
        [1, 22, 18, 9],
        [21, 22, 10, 9],
      ];
      for (const [x, y, w, h] of stones) {
        const c = ["#8f8478", "#988d80", "#857a6e"][Math.floor(r() * 3)];
        px(ctx, ox + x, oy + y, w, h, c);
        px(ctx, ox + x, oy + y, w, 1, "#a99d90");
        px(ctx, ox + x, oy + y + h - 1, w, 1, "#776c61");
      }
      break;
    }
    case T.Plaza: {
      px(ctx, ox, oy, TILE, TILE, "#857866");
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 2; i++) {
          const c = (i + j + v) % 2 ? "#b3a690" : "#a89a84";
          px(ctx, ox + i * 16 + 1, oy + j * 16 + 1, 14, 14, c);
          px(ctx, ox + i * 16 + 1, oy + j * 16 + 1, 14, 1, "#c4b8a2");
        }
      break;
    }
    case T.Dirt: {
      px(ctx, ox, oy, TILE, TILE, "#6f5236");
      speckle(ctx, ox, oy, ["#7d5e3e", "#5f452c", "#8a6a48"], 26, seed);
      break;
    }
    case T.Wood:
    case T.Study: {
      const base = t === T.Study ? ["#6e4a2e", "#7a5434", "#644329"] : ["#8a5a35", "#94643d", "#7e522f"];
      for (let i = 0; i < 4; i++) {
        px(ctx, ox, oy + i * 8, TILE, 8, base[(i + v) % 3]);
        px(ctx, ox, oy + i * 8 + 7, TILE, 1, "#4a3020");
        px(ctx, ox + ((i * 11 + v * 7) % 28), oy + i * 8, 1, 7, "#4a3020");
      }
      break;
    }
    case T.Carpet: {
      px(ctx, ox, oy, TILE, TILE, "#2b3a63");
      px(ctx, ox + 2, oy + 2, 28, 28, "#30416e");
      px(ctx, ox + 14, oy + 14, 4, 4, "#3d5288");
      speckle(ctx, ox, oy, ["#283659", "#34477a"], 10, seed, 1);
      break;
    }
    case T.Cafe: {
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 2; i++) px(ctx, ox + i * 16, oy + j * 16, 16, 16, (i + j) % 2 ? "#d8c3a0" : "#7a4f35");
      px(ctx, ox, oy, TILE, 1, "#00000022");
      break;
    }
    case T.Games: {
      px(ctx, ox, oy, TILE, TILE, "#2e1f47");
      px(ctx, ox, oy, TILE, 1, "#5b3a8a");
      px(ctx, ox, oy, 1, TILE, "#5b3a8a");
      if (v === 0) px(ctx, ox + 15, oy + 15, 2, 2, "#ff4fd8");
      if (v === 2) px(ctx, ox + 8, oy + 22, 2, 2, "#4fd8ff");
      break;
    }
    case T.Water: {
      px(ctx, ox, oy, TILE, TILE, "#1d5f93");
      speckle(ctx, ox, oy, ["#1a5788", "#226aa3"], 14, seed, 3);
      for (let i = 0; i < 2; i++) {
        const x = ox + 3 + Math.floor(r() * 20);
        const y = oy + 4 + Math.floor(r() * 24);
        px(ctx, x, y, 7, 1, "#5fb3e8");
        px(ctx, x + 2, y - 1, 3, 1, "#8fd0f5");
      }
      break;
    }
    case T.Dock: {
      px(ctx, ox, oy, TILE, TILE, "#1d5f93");
      for (let i = 0; i < 4; i++) {
        px(ctx, ox + i * 8, oy, 8, TILE, ["#9a6b3f", "#a5744a", "#8e6238"][(i + v) % 3]);
        px(ctx, ox + i * 8 + 7, oy, 1, TILE, "#5a3b20");
      }
      px(ctx, ox + 3, oy + 4, 2, 2, "#3a2614");
      px(ctx, ox + 27, oy + 26, 2, 2, "#3a2614");
      break;
    }
    case T.Wall: {
      if (v < 2) {
        px(ctx, ox, oy, TILE, TILE, "#262a35");
        px(ctx, ox, oy, TILE, 2, "#3a3f4e");
        speckle(ctx, ox, oy, ["#2d3240", "#20242e"], 8, seed, 3);
      } else {
        px(ctx, ox, oy, TILE, TILE, "#3d4252");
        px(ctx, ox, oy, TILE, 5, "#5d6375");
        px(ctx, ox, oy + 5, TILE, 1, "#262a35");
        for (let row = 0; row < 3; row++) {
          const y = oy + 6 + row * 9;
          px(ctx, ox, y + 8, TILE, 1, "#2a2e3a");
          const off = row % 2 ? 0 : 8;
          for (let x = off; x < TILE; x += 16) px(ctx, ox + x, y, 1, 8, "#2a2e3a");
          px(ctx, ox + 2, y + 1, 10, 1, "#4a5062");
        }
      }
      break;
    }
  }
}

export function createTileset(scene: Phaser.Scene) {
  const [c, ctx] = canvas(TILE * VARIANTS, TILE * TILE_TYPES);
  for (let t = 0; t < TILE_TYPES; t++) for (let v = 0; v < VARIANTS; v++) drawTile(ctx, t as T, v, v * TILE, t * TILE);
  scene.textures.addCanvas("tiles", c);
}

export const tileIndex = (t: T, v: number) => t * VARIANTS + v;

function screenCode(ctx: Ctx, x: number, y: number, w: number, h: number, seed: number) {
  px(ctx, x, y, w, h, "#0d1b2a");
  const r = rand(seed);
  const cols = ["#4fd1ff", "#7cff9b", "#ffcf5c", "#ff7ad9", "#9fb3ff"];
  for (let ly = y + 2; ly < y + h - 2; ly += 3) {
    let lx = x + 2 + Math.floor(r() * 3) * 2;
    while (lx < x + w - 4) {
      const len = 2 + Math.floor(r() * 6);
      px(ctx, lx, ly, Math.min(len, x + w - 2 - lx), 1, cols[Math.floor(r() * cols.length)]);
      lx += len + 2;
      if (r() > 0.75) break;
    }
  }
}

function label(ctx: Ctx, text: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = "center") {
  ctx.font = `bold ${size}px "Inter", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

type Drawer = (o: MapObject) => HTMLCanvasElement;

const drawers: Record<string, Drawer> = {
  tree: (o) => {
    const [c, ctx] = canvas(64, 88);
    const r = rand(o.x * 31 + o.y * 17);
    px(ctx, 26, 58, 12, 26, "#5a3a22");
    px(ctx, 26, 58, 4, 26, "#6f4a2c");
    px(ctx, 20, 82, 24, 4, "#00000033");
    const tones = ["#1f5a2b", "#2a6e34", "#358040", "#43944b"];
    const blobs = [
      [32, 40, 26],
      [18, 46, 16],
      [46, 46, 16],
      [32, 24, 20],
    ];
    tones.forEach((col, i) => {
      ctx.fillStyle = col;
      for (const [bx, by, br] of blobs) {
        ctx.beginPath();
        ctx.arc(bx - i * 1.5, by - i * 2.5, br - i * 4, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    for (let i = 0; i < 18; i++) px(ctx, 10 + r() * 44, 10 + r() * 48, 2, 2, "#5aad5c");
    if (r() > 0.6) for (let i = 0; i < 4; i++) px(ctx, 14 + r() * 36, 20 + r() * 34, 3, 3, "#e8576b");
    return c;
  },
  pine: (o) => {
    const [c, ctx] = canvas(48, 92);
    px(ctx, 20, 74, 8, 16, "#4e321d");
    const tiers = [
      [74, 22, "#1b4d2a"],
      [58, 18, "#22603a"],
      [42, 14, "#2a7043"],
      [26, 10, "#33804d"],
    ] as const;
    for (const [y, half, col] of tiers) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(24, y - 30);
      ctx.lineTo(24 + half, y);
      ctx.lineTo(24 - half, y);
      ctx.closePath();
      ctx.fill();
    }
    const r = rand(o.x * 7 + o.y);
    for (let i = 0; i < 10; i++) px(ctx, 12 + r() * 24, 20 + r() * 50, 2, 2, "#4c9a62");
    return c;
  },
  bush: (o) => {
    const [c, ctx] = canvas(32, 26);
    for (const [col, d] of [
      ["#24602f", 0],
      ["#317a3c", 2],
      ["#3f9149", 4],
    ] as const) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(10, 16 - d, 9 - d / 2, 0, Math.PI * 2);
      ctx.arc(22, 16 - d, 9 - d / 2, 0, Math.PI * 2);
      ctx.arc(16, 11 - d, 9 - d / 2, 0, Math.PI * 2);
      ctx.fill();
    }
    if ((o.x + o.y) % 3 === 0) {
      px(ctx, 9, 9, 3, 3, "#ffd166");
      px(ctx, 20, 12, 3, 3, "#ffd166");
    }
    return c;
  },
  flowers: (o) => {
    const [c, ctx] = canvas(32, 32);
    const r = rand(o.x * 13 + o.y * 7);
    const cols = ["#ff6b8b", "#ffd166", "#f4f1de", "#b388ff", "#ff9f43"];
    for (let i = 0; i < 5; i++) {
      const x = 4 + r() * 22;
      const y = 6 + r() * 20;
      px(ctx, x + 1, y + 3, 1, 3, "#2f6b2c");
      const col = cols[Math.floor(r() * cols.length)];
      px(ctx, x, y, 3, 3, col);
      px(ctx, x + 1, y + 1, 1, 1, "#fff5c0");
    }
    return c;
  },
  rock: () => {
    const [c, ctx] = canvas(32, 24);
    ctx.fillStyle = "#5c5f66";
    ctx.beginPath();
    ctx.ellipse(16, 15, 13, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#7a7e86";
    ctx.beginPath();
    ctx.ellipse(14, 12, 9, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    px(ctx, 10, 9, 4, 2, "#9a9ea6");
    return c;
  },
  lamp: () => {
    const [c, ctx] = canvas(20, 76);
    px(ctx, 5, 70, 10, 5, "#1e1f26");
    px(ctx, 8, 18, 4, 54, "#2a2c35");
    px(ctx, 9, 18, 1, 54, "#454857");
    px(ctx, 3, 6, 14, 14, "#2a2c35");
    px(ctx, 5, 8, 10, 10, "#ffe08a");
    px(ctx, 7, 10, 6, 6, "#fff6cf");
    px(ctx, 1, 3, 18, 4, "#1e1f26");
    return c;
  },
  bench: (o) => {
    const [c, ctx] = canvas(o.w * TILE, 34);
    const w = o.w * TILE;
    px(ctx, 2, 4, w - 4, 6, "#8a5a35");
    px(ctx, 2, 4, w - 4, 2, "#a8723f");
    px(ctx, 2, 14, w - 4, 8, "#8a5a35");
    px(ctx, 2, 14, w - 4, 2, "#a8723f");
    px(ctx, 6, 10, 3, 22, "#2a2c35");
    px(ctx, w - 9, 10, 3, 22, "#2a2c35");
    return c;
  },
  fountain: () => {
    const [c, ctx] = canvas(110, 96);
    ctx.fillStyle = "#6e6a72";
    ctx.beginPath();
    ctx.ellipse(55, 70, 52, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#8e8a92";
    ctx.beginPath();
    ctx.ellipse(55, 66, 50, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#2a8bd0";
    ctx.beginPath();
    ctx.ellipse(55, 66, 42, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#57b6f0";
    ctx.beginPath();
    ctx.ellipse(55, 64, 30, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    px(ctx, 47, 30, 16, 36, "#5c5866");
    px(ctx, 47, 30, 4, 36, "#77737f");
    px(ctx, 33, 6, 44, 30, "#1b2140");
    px(ctx, 35, 8, 40, 26, "#232c57");
    label(ctx, "</>", 55, 21, 16, "#5fd7ff");
    return c;
  },
  campfire: () => {
    const [c, ctx] = canvas(32, 36);
    px(ctx, 4, 26, 24, 5, "#5a3a22");
    px(ctx, 8, 22, 16, 5, "#6f4a2c");
    ctx.fillStyle = "#ff7a1a";
    ctx.beginPath();
    ctx.moveTo(16, 2);
    ctx.lineTo(26, 24);
    ctx.lineTo(6, 24);
    ctx.fill();
    ctx.fillStyle = "#ffd23f";
    ctx.beginPath();
    ctx.moveTo(16, 10);
    ctx.lineTo(22, 24);
    ctx.lineTo(10, 24);
    ctx.fill();
    px(ctx, 14, 18, 4, 6, "#fff3b0");
    return c;
  },
  log: (o) => {
    const [c, ctx] = canvas(o.w * TILE, 22);
    const w = o.w * TILE;
    px(ctx, 2, 6, w - 4, 12, "#6f4a2c");
    px(ctx, 2, 6, w - 4, 3, "#8a5d38");
    px(ctx, 2, 6, 6, 12, "#c79a64");
    px(ctx, 4, 9, 2, 6, "#8a5d38");
    return c;
  },
  meetingTable: (o) => {
    const w = o.w * TILE;
    const [c, ctx] = canvas(w, 76);
    px(ctx, 6, 66, 6, 10, "#3a2616");
    px(ctx, w - 12, 66, 6, 10, "#3a2616");
    px(ctx, 0, 10, w, 58, "#7a4e2c");
    px(ctx, 2, 12, w - 4, 52, "#9a6438");
    px(ctx, 2, 12, w - 4, 3, "#b57a48");
    for (let i = 0; i < 4; i++) {
      const lx = 24 + i * 64;
      px(ctx, lx, 22, 22, 14, "#c9ccd6");
      screenCode(ctx, lx + 2, 24, 18, 10, i + 3);
      px(ctx, lx - 2, 36, 26, 4, "#9da1ad");
      px(ctx, lx + 10, 48, 22, 4, "#9da1ad");
      screenCode(ctx, lx + 12, 52, 18, 8, i + 9);
    }
    px(ctx, w / 2 - 8, 40, 16, 10, "#f4f1de");
    return c;
  },
  chair: () => {
    const [c, ctx] = canvas(32, 34);
    px(ctx, 8, 2, 16, 14, "#1f2433");
    px(ctx, 9, 3, 14, 3, "#2f3650");
    px(ctx, 6, 14, 20, 8, "#2a3045");
    px(ctx, 15, 22, 2, 6, "#555b6e");
    px(ctx, 8, 28, 16, 2, "#555b6e");
    return c;
  },
  whiteboard: (o) => {
    const w = o.w * TILE;
    const [c, ctx] = canvas(w, 46);
    px(ctx, 2, 2, w - 4, 40, "#c0c4cc");
    px(ctx, 5, 5, w - 10, 34, "#f8f9fb");
    px(ctx, 10, 10, 20, 12, "#ffd166");
    px(ctx, 34, 10, 20, 12, "#7cd6ff");
    px(ctx, 58, 10, 20, 12, "#ff8fab");
    px(ctx, 10, 27, 50, 2, "#4f8cff");
    px(ctx, 10, 32, 30, 2, "#38d39f");
    return c;
  },
  tv: (o) => {
    const w = o.w * TILE;
    const [c, ctx] = canvas(w, 46);
    px(ctx, 4, 2, w - 8, 36, "#111318");
    screenCode(ctx, 7, 5, w - 14, 30, o.x * 3 + o.y);
    px(ctx, w / 2 - 3, 38, 6, 6, "#2a2c35");
    return c;
  },
  plant: (o) => {
    const [c, ctx] = canvas(32, 52);
    px(ctx, 8, 36, 16, 14, "#b5651d");
    px(ctx, 8, 36, 16, 3, "#d4813a");
    const r = rand(o.x * 5 + o.y * 11);
    const greens = ["#2a6e34", "#358040", "#43944b", "#57ad5a"];
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = greens[i % 4];
      ctx.beginPath();
      ctx.ellipse(16 + (r() - 0.5) * 18, 22 + (r() - 0.5) * 22, 4, 9, (r() - 0.5) * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    return c;
  },
  desk: (o) => {
    const w = o.w * TILE;
    const [c, ctx] = canvas(w, 62);
    px(ctx, 4, 50, 4, 12, "#3a2616");
    px(ctx, w - 8, 50, 4, 12, "#3a2616");
    px(ctx, 0, 34, w, 18, "#6b4528");
    px(ctx, 0, 34, w, 3, "#8a5a35");
    for (const mx of [10, 52]) {
      px(ctx, mx, 4, 34, 24, "#14161c");
      screenCode(ctx, mx + 2, 6, 30, 20, o.x * 7 + mx + o.y);
      px(ctx, mx + 15, 28, 4, 6, "#2a2c35");
      px(ctx, mx + 9, 32, 16, 2, "#2a2c35");
    }
    px(ctx, 30, 40, 30, 6, "#2a2c35");
    px(ctx, 31, 41, 28, 1, "#555b6e");
    px(ctx, 66, 39, 6, 7, "#f4f1de");
    return c;
  },
  bookshelf: (o) => {
    const w = o.w * TILE;
    const [c, ctx] = canvas(w, 70);
    px(ctx, 0, 0, w, 70, "#4e321d");
    const r = rand(o.y * 19 + o.x);
    const cols = ["#e8576b", "#4f8cff", "#38d39f", "#ffd166", "#b388ff", "#ff9f43", "#f4f1de"];
    for (let s = 0; s < 3; s++) {
      const y = 4 + s * 22;
      px(ctx, 3, y, w - 6, 18, "#2e1d10");
      let x = 5;
      while (x < w - 8) {
        const bw = 4 + Math.floor(r() * 4);
        const bh = 12 + Math.floor(r() * 6);
        px(ctx, x, y + 18 - bh, bw, bh, cols[Math.floor(r() * cols.length)]);
        x += bw + 1;
      }
      px(ctx, 0, y + 18, w, 3, "#6b4528");
    }
    return c;
  },
  poster: (o) => {
    const w = o.w * TILE;
    const [c, ctx] = canvas(w, 44);
    px(ctx, 6, 2, w - 12, 38, "#141826");
    px(ctx, 8, 4, w - 16, 34, "#1d2338");
    label(ctx, "FOCO", w / 2, 13, 9, "#ffd166");
    label(ctx, "DISCIPLINA", w / 2, 22, 8, "#f4f1de");
    label(ctx, "RESULTADOS", w / 2, 31, 8, "#38d39f");
    return c;
  },
  counter: (o) => {
    const w = o.w * TILE;
    const [c, ctx] = canvas(w, 50);
    px(ctx, 0, 6, w, 44, "#5a3a22");
    px(ctx, 0, 6, w, 10, "#c79a64");
    px(ctx, 0, 6, w, 2, "#e0b47e");
    for (let x = 8; x < w; x += 24) px(ctx, x, 20, 14, 24, "#4a2f1b");
    px(ctx, 120, 0, 10, 8, "#f4f1de");
    px(ctx, 134, 1, 10, 7, "#f4f1de");
    px(ctx, 170, -2, 26, 10, "#e8c07a");
    return c;
  },
  coffeeMachine: () => {
    const [c, ctx] = canvas(32, 46);
    px(ctx, 4, 2, 24, 34, "#2a2c35");
    px(ctx, 6, 4, 20, 8, "#454857");
    px(ctx, 9, 6, 6, 4, "#ff4f4f");
    px(ctx, 17, 6, 6, 4, "#38d39f");
    px(ctx, 10, 18, 12, 10, "#111");
    px(ctx, 12, 24, 8, 6, "#f4f1de");
    px(ctx, 14, 19, 4, 5, "#6f4a2c");
    return c;
  },
  cafeTable: (o) => {
    const w = o.w * TILE;
    const [c, ctx] = canvas(w, 44);
    px(ctx, w / 2 - 3, 24, 6, 18, "#2a2c35");
    px(ctx, w / 2 - 10, 40, 20, 3, "#2a2c35");
    ctx.fillStyle = "#c79a64";
    ctx.beginPath();
    ctx.ellipse(w / 2, 20, w / 2 - 4, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e0b47e";
    ctx.beginPath();
    ctx.ellipse(w / 2, 18, w / 2 - 8, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    px(ctx, w / 2 - 14, 12, 7, 7, "#f4f1de");
    px(ctx, w / 2 - 13, 13, 5, 2, "#6f4a2c");
    px(ctx, w / 2 + 4, 14, 12, 8, "#9da1ad");
    return c;
  },
  vending: () => {
    const [c, ctx] = canvas(32, 66);
    px(ctx, 2, 2, 28, 62, "#b0213a");
    px(ctx, 5, 6, 18, 40, "#1b2140");
    const cols = ["#ffd166", "#38d39f", "#4f8cff", "#ff8fab"];
    for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) px(ctx, 7 + i * 5, 8 + j * 8, 4, 5, cols[(i + j) % 4]);
    px(ctx, 25, 10, 3, 14, "#f4f1de");
    px(ctx, 6, 50, 20, 8, "#111");
    return c;
  },
  awning: (o) => {
    const w = o.w * TILE;
    const [c, ctx] = canvas(w, 58);
    for (let x = 0; x < w; x += 16) {
      px(ctx, x, 30, 16, 22, (x / 16) % 2 ? "#f4f1de" : "#d63a4a");
      ctx.fillStyle = (x / 16) % 2 ? "#f4f1de" : "#d63a4a";
      ctx.beginPath();
      ctx.arc(x + 8, 52, 8, 0, Math.PI);
      ctx.fill();
    }
    px(ctx, 0, 28, w, 3, "#7a1f2a");
    px(ctx, w / 2 - 70, 0, 140, 28, "#1a1f2e");
    px(ctx, w / 2 - 68, 2, 136, 24, "#232a3e");
    label(ctx, "☕ Café Dev", w / 2, 15, 15, "#ffd166");
    return c;
  },
  arcade: (o) => {
    const [c, ctx] = canvas(32, 70);
    const hue = ["#ff4fd8", "#4fd8ff", "#ffd166", "#38d39f"][o.x % 4];
    px(ctx, 3, 2, 26, 66, "#1b1530");
    px(ctx, 3, 2, 26, 8, hue);
    px(ctx, 6, 14, 20, 18, "#0d0a1a");
    px(ctx, 8, 16, 16, 14, hue + "88");
    px(ctx, 12, 20, 4, 4, "#fff");
    px(ctx, 3, 34, 26, 10, "#2a2148");
    px(ctx, 9, 37, 3, 3, "#ff4f4f");
    px(ctx, 18, 37, 3, 3, "#4fd8ff");
    px(ctx, 22, 38, 3, 3, "#ffd166");
    return c;
  },
  poolTable: (o) => {
    const w = o.w * TILE;
    const [c, ctx] = canvas(w, 78);
    px(ctx, 6, 66, 8, 12, "#3a2616");
    px(ctx, w - 14, 66, 8, 12, "#3a2616");
    px(ctx, 0, 8, w, 62, "#5a3a22");
    px(ctx, 8, 14, w - 16, 48, "#1f8a4c");
    px(ctx, 8, 14, w - 16, 2, "#2aa35e");
    for (const [x, y] of [
      [8, 14],
      [w / 2 - 3, 12],
      [w - 14, 14],
      [8, 56],
      [w / 2 - 3, 58],
      [w - 14, 56],
    ])
      px(ctx, x, y, 6, 6, "#0a0a0a");
    const balls = ["#ffd166", "#4f8cff", "#e8576b", "#b388ff", "#ff9f43", "#111", "#38d39f"];
    balls.forEach((b, i) => px(ctx, 70 + (i % 3) * 7 + Math.floor(i / 3) * 3, 28 + Math.floor(i / 3) * 7, 5, 5, b));
    px(ctx, 30, 36, 5, 5, "#fff");
    px(ctx, 20, 30, 40, 2, "#c79a64");
    return c;
  },
  sofa: (o) => {
    const w = o.w * TILE;
    const [c, ctx] = canvas(w, 46);
    px(ctx, 0, 4, w, 22, "#6a2c91");
    px(ctx, 0, 4, w, 4, "#8a42b8");
    px(ctx, 0, 22, w, 20, "#7b35a6");
    px(ctx, 0, 4, 10, 38, "#5a2380");
    px(ctx, w - 10, 4, 10, 38, "#5a2380");
    for (let x = 12; x < w - 12; x += (w - 24) / 3) px(ctx, x, 24, 1, 16, "#5a2380");
    return c;
  },
  neon: (o) => {
    const w = o.w * TILE;
    const [c, ctx] = canvas(w, 42);
    px(ctx, 4, 4, w - 8, 32, "#120c22");
    ctx.shadowColor = "#ff4fd8";
    ctx.shadowBlur = 8;
    label(ctx, "🎮 GAMES", w / 2, 20, 15, "#ff7ae5");
    return c;
  },
  signpost: () => {
    const [c, ctx] = canvas(64, 84);
    px(ctx, 29, 10, 6, 72, "#5a3a22");
    const boards = [
      ["Trabalho", "#2b3a63", 1],
      ["Jogos", "#3a2552", -1],
      ["Amigos", "#1f5a3b", 1],
      ["Eventos", "#5a3a22", -1],
    ] as const;
    boards.forEach(([t, col, dir], i) => {
      const y = 8 + i * 14;
      const x = dir > 0 ? 30 : 2;
      px(ctx, x, y, 32, 11, col);
      px(ctx, x, y, 32, 1, "#ffffff44");
      label(ctx, t, x + 16, y + 6, 7, "#f4f1de");
    });
    return c;
  },
  projectBoard: (o) => {
    const w = o.w * TILE;
    const [c, ctx] = canvas(w, 90);
    px(ctx, 8, 60, 4, 30, "#2a2c35");
    px(ctx, w - 12, 60, 4, 30, "#2a2c35");
    px(ctx, 0, 0, w, 64, "#141826");
    px(ctx, 2, 2, w - 4, 60, "#1d2338");
    label(ctx, "★ Projetos", w / 2, 10, 8, "#ffd166");
    ["App Web", "API REST", "Landing", "Mobile", "Game Jam"].forEach((t, i) => {
      px(ctx, 6, 19 + i * 8, 5, 5, "#38d39f");
      label(ctx, t, 14, 22 + i * 8, 6, "#f4f1de", "left");
    });
    return c;
  },
  lily: (o) => {
    const [c, ctx] = canvas(32, 32);
    ctx.fillStyle = "#3f8f3f";
    ctx.beginPath();
    ctx.arc(16, 16, 9, 0.3, Math.PI * 2 - 0.3);
    ctx.lineTo(16, 16);
    ctx.fill();
    if (o.x % 2) {
      px(ctx, 13, 12, 5, 5, "#ff8fab");
      px(ctx, 14, 13, 3, 3, "#ffd6e0");
    }
    return c;
  },
  sign: () => {
    const [c, ctx] = canvas(40, 52);
    px(ctx, 18, 22, 4, 30, "#5a3a22");
    px(ctx, 2, 4, 36, 20, "#8a5a35");
    px(ctx, 4, 6, 32, 16, "#a8723f");
    label(ctx, "🎣 Pesca", 20, 14, 8, "#2a1a0e");
    return c;
  },
};

export function objectTextureKey(o: MapObject) {
  const unique = ["tree", "pine", "bush", "flowers", "plant", "lily", "tv", "desk", "bookshelf", "arcade"].includes(o.kind);
  return unique ? `obj-${o.kind}-${o.x}-${o.y}` : `obj-${o.kind}-${o.w}x${o.h}`;
}

export function ensureObjectTexture(scene: Phaser.Scene, o: MapObject) {
  const key = objectTextureKey(o);
  if (!scene.textures.exists(key)) scene.textures.addCanvas(key, drawers[o.kind](o));
  return key;
}

export function createFxTextures(scene: Phaser.Scene) {
  const [g, gctx] = canvas(128, 128);
  const grad = gctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,255,255,0.9)");
  grad.addColorStop(0.35, "rgba(255,255,255,0.35)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  gctx.fillStyle = grad;
  gctx.fillRect(0, 0, 128, 128);
  scene.textures.addCanvas("glow", g);

  const [s, sctx] = canvas(40, 14);
  sctx.fillStyle = "rgba(0,0,0,0.35)";
  sctx.beginPath();
  sctx.ellipse(20, 7, 18, 6, 0, 0, Math.PI * 2);
  sctx.fill();
  scene.textures.addCanvas("shadow", s);

  const [f, fctx] = canvas(20, 10);
  fctx.fillStyle = "#ff9f43";
  fctx.beginPath();
  fctx.ellipse(9, 5, 8, 4, 0, 0, Math.PI * 2);
  fctx.fill();
  fctx.beginPath();
  fctx.moveTo(15, 5);
  fctx.lineTo(20, 1);
  fctx.lineTo(20, 9);
  fctx.fill();
  px(fctx, 4, 3, 2, 2, "#111");
  scene.textures.addCanvas("fish", f);
}
