import Phaser from "phaser";
import { buildMap, findPath, isBlocked, T, TILE, MAP_W, MAP_H, zoneAt, type VillageMap, type Zone } from "../../../shared/map";
import { AVATARS, type ChatMessage, type PlayerState } from "../../../shared/types";
import { bus, type PositionInfo, type Settings } from "../bus";
import type { GameSocket } from "../net";
import { createFxTextures, createTileset, ensureObjectTexture, tileIndex } from "./textures";

const SPEED = 150;
const FISH = [
  { name: "Tilápia JavaScript", rare: false },
  { name: "Bagre Python", rare: false },
  { name: "Carpa TypeScript", rare: false },
  { name: "Lambari CSS", rare: false },
  { name: "Truta Rust", rare: true },
  { name: "Salmão Go", rare: true },
  { name: "Peixe-Bug 🐛", rare: false },
];

class Avatar {
  sprite: Phaser.GameObjects.Sprite;
  shadow: Phaser.GameObjects.Image;
  nameTag: Phaser.GameObjects.Text;
  bubble?: Phaser.GameObjects.Text;
  bubbleTimer?: Phaser.Time.TimerEvent;
  target = { x: 0, y: 0 };
  moving = false;

  constructor(private scene: Phaser.Scene, public state: PlayerState, isMe: boolean) {
    this.shadow = scene.add.image(state.x, state.y, "shadow");
    this.sprite = scene.add.sprite(state.x, state.y, state.avatar, 1).setOrigin(0.5, 1);
    this.nameTag = scene.add
      .text(state.x, state.y - 84, state.name, {
        fontFamily: "Inter, sans-serif",
        fontSize: "12px",
        fontStyle: "bold",
        color: isMe ? "#ffd166" : state.bot ? "#cfe3ff" : "#ffffff",
        backgroundColor: "#0b1020cc",
        padding: { x: 5, y: 2 },
      })
      .setOrigin(0.5, 1)
      .setResolution(2);
    this.target = { x: state.x, y: state.y };
    this.sync();
  }

  setVisibleName(v: boolean) {
    this.nameTag.setVisible(v);
  }

  say(text: string) {
    this.bubble?.destroy();
    this.bubbleTimer?.remove();
    this.bubble = this.scene.add
      .text(this.sprite.x, this.sprite.y - 104, text, {
        fontFamily: "Inter, sans-serif",
        fontSize: "12px",
        color: "#0b1020",
        backgroundColor: "#ffffff",
        padding: { x: 8, y: 5 },
        wordWrap: { width: 200 },
        align: "center",
      })
      .setOrigin(0.5, 1)
      .setResolution(2);
    this.bubbleTimer = this.scene.time.delayedCall(6000, () => {
      this.bubble?.destroy();
      this.bubble = undefined;
    });
    this.sync();
  }

  setAnim(moving: boolean, flip: boolean) {
    this.sprite.setFlipX(flip);
    if (moving && !this.moving) this.sprite.play(`${this.state.avatar}-walk`);
    if (!moving && this.moving) {
      this.sprite.stop();
      this.sprite.setFrame(1);
    }
    this.moving = moving;
  }

  sync() {
    const { x, y } = this.sprite;
    this.shadow.setPosition(x, y - 2).setDepth(y - 1);
    this.sprite.setDepth(y);
    this.nameTag.setPosition(x, y - 80).setDepth(100000 + y);
    this.bubble?.setPosition(x, y - (this.nameTag.visible ? 102 : 84)).setDepth(200000 + y);
  }

  destroy() {
    this.sprite.destroy();
    this.shadow.destroy();
    this.nameTag.destroy();
    this.bubble?.destroy();
    this.bubbleTimer?.remove();
  }
}

export interface SceneInit {
  socket: GameSocket;
  you: PlayerState;
  players: PlayerState[];
}

export class VillageScene extends Phaser.Scene {
  private map!: VillageMap;
  private socket!: GameSocket;
  private me!: Avatar;
  private others = new Map<string, Avatar>();
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private zone: Zone | undefined;
  private lastSent = 0;
  private lastFrame = 0;
  private lastSentState = "";
  private path: { x: number; y: number }[] = [];
  private hint: string | null = null;
  private settings: Settings = { showNames: true, showBubbles: true };
  private fishing: { state: "waiting" | "bite"; bobber: Phaser.GameObjects.Image; timer: Phaser.Time.TimerEvent } | null = null;
  private unsub: (() => void)[] = [];
  private initData!: SceneInit;

  constructor() {
    super("village");
  }

  init(data: SceneInit) {
    this.initData = data;
    this.socket = data.socket;
  }

  preload() {
    for (const id of AVATARS) this.load.spritesheet(id, `/assets/sprites/${id}.png`, { frameWidth: 64, frameHeight: 80 });
  }

  create() {
    this.map = buildMap();
    createTileset(this);
    createFxTextures(this);
    this.buildGround();
    this.buildObjects();
    this.buildZoneSigns();

    for (const id of AVATARS)
      this.anims.create({ key: `${id}-walk`, frames: this.anims.generateFrameNumbers(id, { frames: [0, 1, 2, 3] }), frameRate: 8, repeat: -1 });

    const { you, players } = this.initData;
    this.me = new Avatar(this, you, true);
    for (const p of players) this.addOther(p);

    const cam = this.cameras.main;
    cam.setBounds(0, 0, MAP_W * TILE, MAP_H * TILE);
    cam.startFollow(this.me.sprite, true, 0.12, 0.12);
    cam.setZoom(window.innerHeight > 900 ? 1.4 : 1.15);
    cam.setBackgroundColor("#0b1020");
    cam.roundPixels = true;

    this.keys = this.input.keyboard!.addKeys("W,A,S,D,UP,DOWN,LEFT,RIGHT,E,SPACE", false) as Record<string, Phaser.Input.Keyboard.Key>;
    this.input.keyboard!.disableGlobalCapture();
    this.input.keyboard!.on("keydown-E", () => !this.isTyping() && this.interact());
    this.input.keyboard!.on("keydown-SPACE", () => !this.isTyping() && this.interact());

    this.input.on("pointerdown", (p: Phaser.Input.Pointer) => this.clickMove(p));
    this.input.on("wheel", (_p: unknown, _o: unknown, _dx: number, dy: number) => {
      cam.setZoom(Phaser.Math.Clamp(cam.zoom - dy * 0.001, 0.6, 2.2));
    });

    this.socket.on("playerJoined", this.onJoined);
    this.socket.on("playerLeft", this.onLeft);
    this.socket.on("playerMoved", this.onMoved);
    this.socket.on("chat", this.onChat);
    this.unsub.push(
      bus.on("settings", (s) => {
        this.settings = s;
        [this.me, ...this.others.values()].forEach((a) => a.setVisibleName(s.showNames));
      }),
    );

    this.time.addEvent({ delay: 150, loop: true, callback: () => this.emitPositions() });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanup());
    this.events.once(Phaser.Scenes.Events.DESTROY, () => this.cleanup());
    this.checkZone();
  }

  private cleanup() {
    this.socket.off("playerJoined", this.onJoined);
    this.socket.off("playerLeft", this.onLeft);
    this.socket.off("playerMoved", this.onMoved);
    this.socket.off("chat", this.onChat);
    this.unsub.forEach((u) => u());
    this.unsub = [];
  }

  private onJoined = (p: PlayerState) => {
    this.addOther(p);
    bus.emit("toast", `👋 ${p.name} entrou no DevVillage`);
  };

  private onLeft = (id: string) => {
    this.others.get(id)?.destroy();
    this.others.delete(id);
  };

  private onMoved = (m: Pick<PlayerState, "id" | "x" | "y" | "flip" | "moving">) => {
    const a = this.others.get(m.id);
    if (!a) return;
    a.target = { x: m.x, y: m.y };
    a.state.flip = m.flip;
    a.state.moving = m.moving;
  };

  private onChat = (m: ChatMessage) => {
    if (!this.settings.showBubbles) return;
    const a = m.playerId === this.me.state.id ? this.me : this.others.get(m.playerId);
    a?.say(m.text);
  };

  private addOther(p: PlayerState) {
    if (this.others.has(p.id) || p.id === this.me?.state.id) return;
    const a = new Avatar(this, p, false);
    a.setVisibleName(this.settings.showNames);
    this.others.set(p.id, a);
  }

  private buildGround() {
    const data: number[][] = [];
    for (let y = 0; y < MAP_H; y++) {
      const row: number[] = [];
      for (let x = 0; x < MAP_W; x++) {
        const t = this.map.ground[y][x];
        const h = (x * 73856093) ^ (y * 19349663);
        let v = Math.abs(h) % 4;
        if (t === T.Wall) {
          const below = y + 1 < MAP_H ? this.map.ground[y + 1][x] : T.Wall;
          v = below === T.Wall ? v % 2 : 2 + (v % 2);
        }
        row.push(tileIndex(t, v));
      }
      data.push(row);
    }
    const tm = this.make.tilemap({ data, tileWidth: TILE, tileHeight: TILE });
    const ts = tm.addTilesetImage("tiles", "tiles", TILE, TILE, 0, 0)!;
    tm.createLayer(0, ts, 0, 0)!.setDepth(-10);

    const water = this.add.graphics().setDepth(-9);
    let tw = 0;
    this.time.addEvent({
      delay: 120,
      loop: true,
      callback: () => {
        tw += 1;
        water.clear();
        for (let i = 0; i < 26; i++) {
          const sx = 3 + ((i * 7) % 21);
          const sy = 31 + ((i * 5) % 10);
          if (this.map.ground[sy][sx] !== T.Water) continue;
          const phase = (tw + i * 9) % 40;
          if (phase > 12) continue;
          water.fillStyle(0xbfe8ff, 0.7 - phase / 20);
          water.fillRect(sx * TILE + 6 + phase, sy * TILE + 10 + ((i * 3) % 14), 6, 1);
        }
      },
    });
  }

  private buildObjects() {
    for (const o of this.map.objects) {
      const key = ensureObjectTexture(this, o);
      const cx = (o.x + o.w / 2) * TILE;
      const bottom = (o.y + o.h) * TILE;
      const img = this.add.image(cx, bottom, key).setOrigin(0.5, 1);
      let depth = bottom;
      if (o.flat) depth = -5;
      if (o.kind === "coffeeMachine") depth = bottom + 2;
      if (["whiteboard", "tv", "poster", "neon"].includes(o.kind) && o.y <= 3) depth = -4;
      if (o.kind === "neon" || o.kind === "awning") depth = o.kind === "awning" ? bottom + TILE : -4;
      if (o.kind === "chair") depth = bottom - 20;
      img.setDepth(depth);

      if (o.kind === "lamp") this.addGlow(cx, bottom - 62, 0xffc46b, 0.55, 1.4);
      if (o.kind === "campfire") {
        this.addGlow(cx, bottom - 14, 0xff8a2a, 0.75, 2.4, true);
        this.tweens.add({ targets: img, scaleY: 1.08, scaleX: 0.96, yoyo: true, repeat: -1, duration: 220 });
      }
      if (o.kind === "fountain") this.addGlow(cx, bottom - 70, 0x4fd1ff, 0.5, 1.6, true);
      if (o.kind === "neon") this.addGlow(cx, bottom - 20, 0xff4fd8, 0.45, 1.8, true);
      if (o.kind === "arcade") this.addGlow(cx, bottom - 44, 0x9f7aff, 0.35, 0.8, true);
      if (o.kind === "awning") this.addGlow(cx, bottom - 30, 0xffd166, 0.25, 2);
    }
  }

  private addGlow(x: number, y: number, color: number, alpha: number, scale: number, flicker = false) {
    const g = this.add.image(x, y, "glow").setTint(color).setAlpha(alpha).setScale(scale).setBlendMode(Phaser.BlendModes.ADD).setDepth(150000);
    if (flicker) this.tweens.add({ targets: g, alpha: alpha * 0.6, yoyo: true, repeat: -1, duration: 600 + Math.random() * 400 });
  }

  private buildZoneSigns() {
    for (const z of this.map.zones) {
      if (z.id === "plaza" || z.id === "lake" || z.id === "cafe") continue;
      const x = (z.x + z.w / 2) * TILE;
      const y = z.y * TILE - 6;
      this.add
        .text(x, y, z.name, {
          fontFamily: "Inter, sans-serif",
          fontSize: "16px",
          fontStyle: "bold",
          color: "#ffffff",
          backgroundColor: "#141a2ee6",
          padding: { x: 12, y: 5 },
        })
        .setOrigin(0.5, 1)
        .setResolution(2)
        .setDepth(-3)
        .setStroke(z.color, 0);
    }
  }

  private isTyping() {
    const el = document.activeElement;
    return !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA");
  }

  private clickMove(p: Phaser.Input.Pointer) {
    const tx = Math.floor(p.worldX / TILE);
    const ty = Math.floor(p.worldY / TILE);
    if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H || this.map.solid[ty][tx]) return;
    const from = { x: Math.floor(this.me.sprite.x / TILE), y: Math.floor(this.me.sprite.y / TILE) };
    const path = findPath(this.map, from, { x: tx, y: ty });
    if (path) {
      this.path = path.slice(1).map((n) => ({ x: n.x * TILE + TILE / 2, y: n.y * TILE + TILE / 2 }));
      this.cancelFishing(false);
    }
  }

  private blocked(x: number, y: number) {
    return isBlocked(this.map, x - 10, y - 2) || isBlocked(this.map, x + 10, y - 2) || isBlocked(this.map, x - 10, y - 12) || isBlocked(this.map, x + 10, y - 12);
  }

  update(time: number) {
    const now = performance.now();
    const dt = Math.min((now - (this.lastFrame || now)) / 1000, 0.1);
    this.lastFrame = now;
    const k = this.keys;
    let vx = 0;
    let vy = 0;
    if (!this.isTyping()) {
      if (k.A.isDown || k.LEFT.isDown) vx -= 1;
      if (k.D.isDown || k.RIGHT.isDown) vx += 1;
      if (k.W.isDown || k.UP.isDown) vy -= 1;
      if (k.S.isDown || k.DOWN.isDown) vy += 1;
    }
    const s = this.me.sprite;
    if (vx || vy) {
      this.path = [];
      this.cancelFishing(false);
    } else if (this.path.length) {
      const n = this.path[0];
      const dx = n.x - s.x;
      const dy = n.y - s.y;
      const d = Math.hypot(dx, dy);
      if (d < 4) this.path.shift();
      else {
        vx = dx / d;
        vy = dy / d;
      }
    }
    const moving = vx !== 0 || vy !== 0;
    if (moving) {
      const len = Math.hypot(vx, vy);
      const step = SPEED * dt;
      const nx = s.x + (vx / len) * step;
      const ny = s.y + (vy / len) * step;
      if (!this.blocked(nx, s.y)) s.x = nx;
      if (!this.blocked(s.x, ny)) s.y = ny;
      if (vx !== 0) this.me.state.flip = vx < 0;
    }
    this.me.setAnim(moving, this.me.state.flip);
    this.me.state.x = s.x;
    this.me.state.y = s.y;
    this.me.sync();

    const stateKey = `${Math.round(s.x)},${Math.round(s.y)},${moving},${this.me.state.flip}`;
    if (stateKey !== this.lastSentState && (time - this.lastSent > 60 || !moving)) {
      this.lastSent = time;
      this.lastSentState = stateKey;
      this.socket.emit("move", { x: s.x, y: s.y, flip: this.me.state.flip, moving });
    }

    for (const a of this.others.values()) {
      const sp = a.sprite;
      sp.x += (a.target.x - sp.x) * Math.min(1, dt * 10);
      sp.y += (a.target.y - sp.y) * Math.min(1, dt * 10);
      a.setAnim(a.state.moving || Math.hypot(a.target.x - sp.x, a.target.y - sp.y) > 2, a.state.flip);
      a.sync();
    }

    if (moving) this.checkZone();
    this.updateHint();
  }

  private checkZone() {
    const z = zoneAt(this.me.sprite.x, this.me.sprite.y - 4);
    if (z?.id !== this.zone?.id) {
      this.zone = z;
      bus.emit("zone", z);
    }
  }

  private nearFishing() {
    const tx = Math.floor(this.me.sprite.x / TILE);
    const ty = Math.floor((this.me.sprite.y - 4) / TILE);
    return this.map.fishingSpots.some((f) => f.x === tx && f.y === ty);
  }

  private near(kind: string, dist = 56) {
    const { x, y } = this.me.sprite;
    return this.map.objects.some((o) => {
      if (o.kind !== kind) return false;
      const cx = Phaser.Math.Clamp(x, o.x * TILE, (o.x + o.w) * TILE);
      const cy = Phaser.Math.Clamp(y, o.y * TILE, (o.y + o.h) * TILE);
      return Math.hypot(cx - x, cy - y) < dist;
    });
  }

  private updateHint() {
    let h: string | null = null;
    if (this.fishing?.state === "bite") h = "❗ Fisgou! Aperte E agora!";
    else if (this.fishing) h = "🎣 Pescando... (mova-se para cancelar)";
    else if (this.nearFishing()) h = "Aperte E para pescar 🎣";
    else if (this.near("coffeeMachine")) h = "Aperte E para tomar um café ☕";
    else if (this.near("projectBoard")) h = "Aperte E para ver os projetos 📋";
    else if (this.near("arcade", 44)) h = "Aperte E para jogar 🕹️";
    else if (this.near("poolTable", 44)) h = "Aperte E para jogar sinuca 🎱";
    if (h !== this.hint) {
      this.hint = h;
      bus.emit("hint", h);
    }
  }

  private interact() {
    if (this.fishing) {
      if (this.fishing.state === "bite") this.catchFish();
      return;
    }
    if (this.nearFishing()) return this.startFishing();
    if (this.near("coffeeMachine")) {
      bus.emit("toast", "☕ Café tomado! Energia +100");
      bus.emit("achievement", "coffee");
      this.me.say("☕ Hora do café!");
      return;
    }
    if (this.near("projectBoard")) return bus.emit("openPanel", "projects");
    if (this.near("arcade", 44)) {
      const score = Math.floor(Math.random() * 9000) + 1000;
      bus.emit("toast", `🕹️ Você fez ${score} pontos no fliperama!`);
      bus.emit("achievement", "gamer");
      return;
    }
    if (this.near("poolTable", 44)) {
      bus.emit("toast", Math.random() > 0.5 ? "🎱 Bola 8 na caçapa! Vitória!" : "🎱 Errou a tacada... tente de novo!");
      bus.emit("achievement", "gamer");
    }
  }

  private startFishing() {
    const s = this.me.sprite;
    this.me.state.flip = true;
    this.me.setAnim(false, true);
    const bobber = this.add.image(s.x - 70, s.y - 6, "glow").setTint(0xff4f4f).setScale(0.12).setDepth(s.y - 2);
    const timer = this.time.delayedCall(2000 + Math.random() * 3500, () => {
      if (!this.fishing) return;
      this.fishing.state = "bite";
      this.tweens.add({ targets: bobber, y: bobber.y + 4, yoyo: true, repeat: 6, duration: 80 });
      this.fishing.timer = this.time.delayedCall(1300, () => {
        bus.emit("toast", "💨 O peixe escapou! Tente de novo.");
        this.cancelFishing(false);
      });
    });
    this.fishing = { state: "waiting", bobber, timer };
  }

  private catchFish() {
    const fish = Phaser.Utils.Array.GetRandom(FISH);
    const s = this.me.sprite;
    const f = this.add.image(s.x - 70, s.y - 6, "fish").setScale(2).setDepth(300000);
    this.tweens.add({ targets: f, x: s.x, y: s.y - 100, duration: 500, ease: "Quad.out", onComplete: () => this.time.delayedCall(900, () => f.destroy()) });
    bus.emit("toast", `🐟 Você pescou: ${fish.name}${fish.rare ? " ✨ (raro!)" : ""}`);
    bus.emit("achievement", fish.rare ? "rare-fish" : "fisher");
    bus.emit("achievement", "fisher");
    this.cancelFishing(true);
  }

  private cancelFishing(_caught: boolean) {
    if (!this.fishing) return;
    this.fishing.timer.remove();
    this.fishing.bobber.destroy();
    this.fishing = null;
  }

  private emitPositions() {
    const list: PositionInfo[] = [this.me, ...this.others.values()].map((a) => ({
      id: a.state.id,
      name: a.state.name,
      role: a.state.role,
      avatar: a.state.avatar,
      x: a.sprite.x,
      y: a.sprite.y,
      isMe: a === this.me,
      bot: a.state.bot,
    }));
    bus.emit("positions", list);
  }
}
