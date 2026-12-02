import { useEffect, useRef } from "react";
import { MAP_H, MAP_W, T, type VillageMap } from "../../../shared/map";
import type { PositionInfo } from "../bus";

const COLORS: Record<number, string> = {
  [T.Grass]: "#2f5f2c",
  [T.Path]: "#7d7368",
  [T.Plaza]: "#a3967f",
  [T.Dirt]: "#6f5236",
  [T.Wood]: "#8a5a35",
  [T.Study]: "#6e4a2e",
  [T.Carpet]: "#2f4170",
  [T.Cafe]: "#a8805a",
  [T.Games]: "#3e2a5e",
  [T.Water]: "#1d5f93",
  [T.Dock]: "#9a6b3f",
  [T.Wall]: "#1a1d26",
};

const S = 3;

export function Minimap({ map, positions, online }: { map: VillageMap; positions: PositionInfo[]; online: number }) {
  const baseRef = useRef<HTMLCanvasElement | null>(null);
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = document.createElement("canvas");
    c.width = MAP_W * S;
    c.height = MAP_H * S;
    const ctx = c.getContext("2d")!;
    for (let y = 0; y < MAP_H; y++)
      for (let x = 0; x < MAP_W; x++) {
        ctx.fillStyle = COLORS[map.ground[y][x]];
        ctx.fillRect(x * S, y * S, S, S);
      }
    for (const o of map.objects)
      if (o.kind === "tree" || o.kind === "pine") {
        ctx.fillStyle = "#1f4523";
        ctx.fillRect(o.x * S, o.y * S, S, S);
      }
    baseRef.current = c;
  }, [map]);

  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx || !baseRef.current) return;
    ctx.drawImage(baseRef.current, 0, 0);
    for (const p of positions) {
      ctx.fillStyle = p.isMe ? "#ffd166" : p.bot ? "#9fb3ff" : "#38d39f";
      const r = p.isMe ? 3.5 : 2.5;
      ctx.beginPath();
      ctx.arc((p.x / 32) * S, ((p.y - 6) / 32) * S, r, 0, Math.PI * 2);
      ctx.fill();
      if (p.isMe) {
        ctx.strokeStyle = "#0b1020";
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
  }, [positions]);

  return (
    <div className="minimap panel">
      <canvas ref={ref} width={MAP_W * S} height={MAP_H * S} />
      <div className="minimap-foot">
        <span className="dot green" /> Online: {online}
      </div>
    </div>
  );
}
