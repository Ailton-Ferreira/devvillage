import Phaser from "phaser";
import { VillageScene, type SceneInit } from "./VillageScene";

export function startGame(parent: HTMLElement, init: SceneInit) {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    backgroundColor: "#0b1020",
    pixelArt: true,
    scale: { mode: Phaser.Scale.RESIZE, width: parent.clientWidth, height: parent.clientHeight },
    scene: [],
  });
  game.scene.add("village", VillageScene, true, init);
  if (import.meta.env.DEV) (window as unknown as { __game: Phaser.Game }).__game = game;
  return game;
}
