import type { AvatarId } from "../../../shared/types";

export function AvatarPreview({ avatar, scale = 1, walking = true }: { avatar: AvatarId; scale?: number; walking?: boolean }) {
  return (
    <div className="avatar-box" style={{ width: 64 * scale, height: 80 * scale }}>
      <div
        className={`avatar-sprite ${walking ? "walking" : ""}`}
        style={{ backgroundImage: `url(/assets/sprites/${avatar}.png)`, transform: `scale(${scale})` }}
      />
    </div>
  );
}

export function AvatarHead({ avatar, size = 32 }: { avatar: AvatarId; size?: number }) {
  return (
    <div className="avatar-head" style={{ width: size, height: size }}>
      <div
        style={{
          width: 64,
          height: 80,
          backgroundImage: `url(/assets/sprites/${avatar}.png)`,
          backgroundPosition: "-64px 0",
          transform: `scale(${(size / 34) * 1})`,
          transformOrigin: "50% 8%",
          marginLeft: (size - 64) / 2,
          marginTop: -2,
          imageRendering: "pixelated",
        }}
      />
    </div>
  );
}
