import Phaser from "phaser";
import "./style.css";
import { PortDemoScene } from "./scenes/PortDemoScene";

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.CANVAS,
  parent: "game-root",
  width: 960,
  height: 600,
  backgroundColor: "#0f172a",
  pixelArt: true,
  scene: [PortDemoScene],
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  }
};

new Phaser.Game(config);
