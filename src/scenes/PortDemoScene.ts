import Phaser from "phaser";
import { createWords, type WordEntry } from "../data/words";

type GamePhase =
  | "idle"
  | "task_prompt"
  | "p0_collecting_letters"
  | "p0_spelling"
  | "p1_lens_repair"
  | "completed";

type LetterTile = {
  letter: string;
  container: Phaser.GameObjects.Container;
  homeX: number;
  homeY: number;
  slotIndex: number | null;
};

type SpellSlot = {
  index: number;
  x: number;
  y: number;
  box: Phaser.GameObjects.Rectangle;
  tile: LetterTile | null;
};

type Fragment = {
  word: WordEntry;
  container: Phaser.GameObjects.Container;
  brokenText: Phaser.GameObjects.Text;
  clearText: Phaser.GameObjects.Text;
  repairedMark: Phaser.GameObjects.Text;
  x: number;
  y: number;
};

declare global {
  interface Window {
    render_game_to_text?: () => string;
    advanceTime?: (ms: number) => void;
  }
}

const WORLD_WIDTH = 960;
const WORLD_HEIGHT = 600;
const WORD_ORDER = ["gate", "port", "ship", "dock", "safe"];

export class PortDemoScene extends Phaser.Scene {
  private phase: GamePhase = "idle";
  private words: WordEntry[] = createWords();
  private player!: Phaser.GameObjects.Rectangle;
  private playerLabel!: Phaser.GameObjects.Text;
  private question!: Phaser.GameObjects.Container;
  private questionHint!: Phaser.GameObjects.Text;
  private door!: Phaser.GameObjects.Rectangle;
  private doorCracks: Phaser.GameObjects.Line[] = [];
  private doorLabel!: Phaser.GameObjects.Text;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private hudText!: Phaser.GameObjects.Text;
  private statusText!: Phaser.GameObjects.Text;
  private modal?: Phaser.GameObjects.Container;
  private collectedLetters = 0;
  private totalLetters = 0;
  private collectContainers: Phaser.GameObjects.Container[] = [];
  private spellUi: Phaser.GameObjects.GameObject[] = [];
  private tiles: LetterTile[] = [];
  private slots: SpellSlot[] = [];
  private currentWordIndex = 0;
  private errorText?: Phaser.GameObjects.Text;
  private fragments: Fragment[] = [];
  private librarySlots: Phaser.GameObjects.Text[] = [];
  private lensActive = false;
  private lens?: Phaser.GameObjects.Graphics;
  private lensRing?: Phaser.GameObjects.Graphics;
  private dimOverlay?: Phaser.GameObjects.Graphics;
  private lensPrompt?: Phaser.GameObjects.Text;
  private p1InputText?: Phaser.GameObjects.Text;
  private activeFragment?: Fragment;
  private typedInput = "";
  private elapsedMs = 0;

  constructor() {
    super("PortDemoScene");
  }

  create(): void {
    this.keys = this.input.keyboard!.addKeys("W,A,S,D,L,ENTER,BACKSPACE") as Record<
      string,
      Phaser.Input.Keyboard.Key
    >;

    this.input.keyboard!.on("keydown", (event: KeyboardEvent) => this.handleKeyDown(event));
    this.createTitleScreen();
    this.installTestHooks();
  }

  update(_: number, delta: number): void {
    this.elapsedMs += delta;
    this.movePlayer(delta);
    this.updateQuestionHint();
    this.updateLens();
  }

  private createTitleScreen(): void {
    this.phase = "idle";
    this.add.rectangle(WORLD_WIDTH / 2, WORLD_HEIGHT / 2, WORLD_WIDTH, WORLD_HEIGHT, 0x0f172a);
    this.add.text(WORLD_WIDTH / 2, 135, "港口任务 Demo", {
      fontSize: "44px",
      color: "#f8fafc",
      fontStyle: "bold"
    }).setOrigin(0.5);
    this.add.text(WORLD_WIDTH / 2, 205, "P0 收集字母拼词 + P1 透镜修复语义碎片", {
      fontSize: "20px",
      color: "#cbd5e1"
    }).setOrigin(0.5);

    const start = this.add.container(WORLD_WIDTH / 2, 310);
    const bg = this.add.rectangle(0, 0, 210, 56, 0xfacc15, 0.95).setStrokeStyle(3, 0xfef08a);
    const label = this.add.text(0, 0, "开始任务", {
      fontSize: "24px",
      color: "#1e293b",
      fontStyle: "bold"
    }).setOrigin(0.5);
    start.add([bg, label]);
    this.setCenteredInteractive(start, 210, 56);
    start.on("pointerdown", () => this.startHarbor());

    this.add.text(WORLD_WIDTH / 2, 395, "点击问号接任务；WASD 移动，P1 阶段按 L 打开透镜", {
      fontSize: "16px",
      color: "#94a3b8"
    }).setOrigin(0.5);
  }

  private startHarbor(): void {
    this.children.removeAll();
    this.phase = "idle";
    this.drawHarbor();
    this.createHud();
    this.createQuestionMarker();
    this.createPlayer();
    this.setStatus("点击黄色问号，接取港口修复任务。");
  }

  private drawHarbor(): void {
    this.add.rectangle(WORLD_WIDTH / 2, WORLD_HEIGHT / 2, WORLD_WIDTH, WORLD_HEIGHT, 0x1e3a5f);
    this.add.rectangle(WORLD_WIDTH / 2, 500, WORLD_WIDTH, 200, 0x475569);
    this.add.rectangle(WORLD_WIDTH / 2, 430, WORLD_WIDTH, 38, 0x334155);
    this.add.rectangle(160, 476, 210, 16, 0x7c2d12);
    this.add.rectangle(140, 514, 18, 78, 0x7c2d12);
    this.add.rectangle(292, 514, 18, 78, 0x7c2d12);
    this.add.rectangle(720, 455, 130, 44, 0x64748b).setStrokeStyle(2, 0x94a3b8);
    this.add.text(720, 455, "ship", { fontSize: "24px", color: "#e0f2fe" }).setOrigin(0.5);

    this.door = this.add.rectangle(790, 305, 130, 170, 0x7f1d1d).setStrokeStyle(5, 0x451a03);
    this.doorLabel = this.add.text(790, 406, "破损港口大门", {
      fontSize: "16px",
      color: "#fee2e2"
    }).setOrigin(0.5);
    this.doorCracks = [
      this.add.line(0, 0, 755, 240, 810, 310, 0xfef2f2).setLineWidth(3),
      this.add.line(0, 0, 825, 250, 780, 350, 0xfef2f2).setLineWidth(3),
      this.add.line(0, 0, 790, 230, 840, 315, 0xfef2f2).setLineWidth(2)
    ];
  }

  private createHud(): void {
    this.hudText = this.add.text(18, 16, "", {
      fontSize: "17px",
      color: "#f8fafc",
      backgroundColor: "#0f172acc",
      padding: { x: 10, y: 8 }
    }).setDepth(20);
    this.statusText = this.add.text(18, 554, "", {
      fontSize: "17px",
      color: "#f8fafc",
      backgroundColor: "#0f172acc",
      padding: { x: 10, y: 8 }
    }).setDepth(20);
    this.refreshHud();
  }

  private createPlayer(): void {
    this.player = this.add.rectangle(230, 390, 34, 42, 0x38bdf8).setStrokeStyle(3, 0xe0f2fe);
    this.playerLabel = this.add.text(230, 390, "P", {
      fontSize: "22px",
      color: "#082f49",
      fontStyle: "bold"
    }).setOrigin(0.5);
  }

  private createQuestionMarker(): void {
    this.question = this.add.container(655, 335);
    const circle = this.add.circle(0, 0, 26, 0xfacc15).setStrokeStyle(4, 0xfef08a);
    const q = this.add.text(0, -1, "?", {
      fontSize: "36px",
      color: "#713f12",
      fontStyle: "bold"
    }).setOrigin(0.5);
    this.questionHint = this.add.text(0, 42, "点击接任务", {
      fontSize: "14px",
      color: "#fde68a"
    }).setOrigin(0.5);
    this.question.add([circle, q, this.questionHint]);
    this.setCenteredInteractive(this.question, 128, 110);
    this.question.on("pointerdown", () => this.tryOpenTaskPrompt());
  }

  private movePlayer(delta: number): void {
    if (!this.player || this.modal) {
      return;
    }
    const speed = 230;
    let dx = 0;
    let dy = 0;
    if (this.keys.A.isDown) dx -= 1;
    if (this.keys.D.isDown) dx += 1;
    if (this.keys.W.isDown) dy -= 1;
    if (this.keys.S.isDown) dy += 1;
    if (dx === 0 && dy === 0) return;

    const length = Math.hypot(dx, dy) || 1;
    const step = (speed * delta) / 1000;
    const x = Phaser.Math.Clamp(this.player.x + (dx / length) * step, 30, WORLD_WIDTH - 30);
    const y = Phaser.Math.Clamp(this.player.y + (dy / length) * step, 225, WORLD_HEIGHT - 40);
    this.player.setPosition(x, y);
    this.playerLabel.setPosition(x, y);
  }

  private updateQuestionHint(): void {
    if (!this.player || !this.questionHint || this.phase !== "idle") {
      return;
    }
    this.questionHint.setText("点击接任务");
  }

  private tryOpenTaskPrompt(): void {
    if (this.phase !== "idle") return;
    this.phase = "task_prompt";
    this.showModal("港口任务", ["请寻找场景中散落的字母。"], [
      { label: "取消", onClick: () => this.closeTaskPrompt() },
      { label: "接取", onClick: () => this.startP0Collecting() }
    ]);
  }

  private closeTaskPrompt(): void {
    this.closeModal();
    this.phase = "idle";
    this.setStatus("任务已取消，可再次点击黄色问号接取。");
  }

  private startP0Collecting(): void {
    this.closeModal();
    this.phase = "p0_collecting_letters";
    this.question.setVisible(false);
    this.collectedLetters = 0;
    this.totalLetters = this.words.reduce((sum, item) => sum + item.letters.length, 0);
    this.spawnLetters();
    this.setStatus("点击场景中的字母进行收集。");
    this.refreshHud();
  }

  private spawnLetters(): void {
    const positions = [
      [105, 315], [184, 260], [302, 342], [418, 284], [518, 378],
      [858, 440], [612, 465], [245, 515], [92, 540], [385, 500],
      [740, 522], [860, 250], [684, 254], [575, 312], [342, 238],
      [128, 420], [472, 540], [692, 392], [812, 510], [535, 232]
    ];
    const letters = this.words.flatMap((word) => word.letters);
    letters.forEach((letter, index) => {
      const [x, y] = positions[index];
      const container = this.add.container(x, y).setDepth(8);
      const bg = this.add.circle(0, 0, 19, 0xf8fafc).setStrokeStyle(3, 0x38bdf8);
      const text = this.add.text(0, 0, letter.toUpperCase(), {
        fontSize: "20px",
        color: "#0f172a",
        fontStyle: "bold"
      }).setOrigin(0.5);
      container.add([bg, text]);
      this.setCenteredInteractive(container, 40, 40);
      container.on("pointerdown", () => {
        container.disableInteractive();
        this.tweens.add({
          targets: container,
          y: y - 28,
          alpha: 0,
          scale: 1.35,
          duration: 180,
          onComplete: () => container.destroy()
        });
        this.collectedLetters += 1;
        this.refreshHud();
        if (this.collectedLetters === this.totalLetters) {
          this.time.delayedCall(220, () => this.startSpelling());
        }
      });
      this.collectContainers.push(container);
    });
  }

  private startSpelling(): void {
    this.phase = "p0_spelling";
    this.clearCollectibles();
    this.currentWordIndex = 0;
    this.setStatus("收集完成。拖拽字母到拼写框，填满后自动判定。");
    this.showSpellingWord();
  }

  private showSpellingWord(): void {
    this.clearSpellUi();
    const word = this.words[this.currentWordIndex];
    this.refreshHud();

    const title = this.add.text(WORLD_WIDTH / 2, 54, `拼写 ${this.currentWordIndex + 1}/5`, {
      fontSize: "26px",
      color: "#f8fafc",
      backgroundColor: "#0f172acc",
      padding: { x: 14, y: 8 }
    }).setOrigin(0.5).setDepth(15);
    const hint = this.add.text(WORLD_WIDTH / 2, 94, `目标释义：${word.zh} | ${word.partOfSpeech}`, {
      fontSize: "18px",
      color: "#fde68a",
      backgroundColor: "#0f172acc",
      padding: { x: 12, y: 7 }
    }).setOrigin(0.5).setDepth(15);
    this.spellUi.push(title, hint);

    const slotStart = WORLD_WIDTH / 2 - ((word.letters.length - 1) * 68) / 2;
    word.letters.forEach((_, index) => {
      const x = slotStart + index * 68;
      const y = 205;
      const box = this.add.rectangle(x, y, 54, 54, 0x1e293b, 0.96).setStrokeStyle(3, 0xfacc15).setDepth(12);
      this.slots.push({ index, x, y, box, tile: null });
      this.spellUi.push(box);
    });

    const shuffled = this.shuffleLetters(word.letters);
    const trayStart = WORLD_WIDTH / 2 - ((shuffled.length - 1) * 76) / 2;
    shuffled.forEach((letter, index) => {
      const tile = this.createDraggableTile(letter, trayStart + index * 76, 485);
      this.tiles.push(tile);
      this.spellUi.push(tile.container);
    });
  }

  private shuffleLetters(letters: string[]): string[] {
    if (letters.join("") === "gate") return ["t", "g", "e", "a"];
    if (letters.join("") === "port") return ["r", "t", "p", "o"];
    if (letters.join("") === "ship") return ["i", "s", "p", "h"];
    if (letters.join("") === "dock") return ["c", "k", "d", "o"];
    return ["f", "e", "s", "a"];
  }

  private createDraggableTile(letter: string, x: number, y: number): LetterTile {
    const container = this.add.container(x, y).setDepth(18);
    const bg = this.add.rectangle(0, 0, 58, 58, 0xf8fafc).setStrokeStyle(3, 0x38bdf8);
    const text = this.add.text(0, 0, letter.toUpperCase(), {
      fontSize: "28px",
      color: "#0f172a",
      fontStyle: "bold"
    }).setOrigin(0.5);
    container.add([bg, text]);
    this.setCenteredInteractive(container, 58, 58);
    const tile: LetterTile = { letter, container, homeX: x, homeY: y, slotIndex: null };

    this.input.setDraggable(container);
    container.on("dragstart", () => {
      this.clearError();
      if (tile.slotIndex !== null) {
        this.slots[tile.slotIndex].tile = null;
        tile.slotIndex = null;
      }
      container.setDepth(30);
    });
    container.on("drag", (_pointer: Phaser.Input.Pointer, dragX: number, dragY: number) => {
      container.setPosition(dragX, dragY);
    });
    container.on("dragend", () => {
      container.setDepth(18);
      this.placeTileOrReturn(tile);
    });
    return tile;
  }

  private placeTileOrReturn(tile: LetterTile): void {
    const nearest = this.slots
      .filter((slot) => !slot.tile)
      .map((slot) => ({
        slot,
        distance: Phaser.Math.Distance.Between(tile.container.x, tile.container.y, slot.x, slot.y)
      }))
      .sort((a, b) => a.distance - b.distance)[0];

    if (nearest && nearest.distance < 54) {
      nearest.slot.tile = tile;
      tile.slotIndex = nearest.slot.index;
      tile.container.setPosition(nearest.slot.x, nearest.slot.y);
      this.checkSpellingIfFilled();
      return;
    }

    this.returnTile(tile);
  }

  private checkSpellingIfFilled(): void {
    if (this.slots.some((slot) => !slot.tile)) return;

    const word = this.words[this.currentWordIndex];
    const actual = this.slots.map((slot) => slot.tile?.letter ?? "").join("");
    if (actual === word.word) {
      word.spelled = true;
      this.showModal("拼写正确", [`${word.word} - ${word.zh}`, `词性：${word.partOfSpeech}`], [
        { label: "确认", onClick: () => this.confirmSpelledWord() }
      ]);
      return;
    }

    this.showError("拼写不对：正确位置保留，错误字母回到下方。");
    this.slots.forEach((slot, index) => {
      if (!slot.tile) return;
      if (slot.tile.letter === word.letters[index]) return;
      const wrongTile = slot.tile;
      slot.tile = null;
      wrongTile.slotIndex = null;
      this.tweens.add({
        targets: wrongTile.container,
        x: wrongTile.container.x + 8,
        yoyo: true,
        repeat: 3,
        duration: 45,
        onComplete: () => this.returnTile(wrongTile)
      });
    });
  }

  private confirmSpelledWord(): void {
    this.closeModal();
    this.currentWordIndex += 1;
    if (this.currentWordIndex >= WORD_ORDER.length) {
      this.clearSpellUi();
      this.startP1();
      return;
    }
    this.showSpellingWord();
  }

  private startP1(): void {
    this.phase = "p1_lens_repair";
    this.lensActive = false;
    this.activeFragment = undefined;
    this.typedInput = "";
    this.setStatus("P0 完成。按 L 打开透镜，移动鼠标修复语义碎片。");
    this.createFragmentLibrary();
    this.spawnFragments();
    this.createLensVisuals();
    this.refreshHud();
  }

  private createFragmentLibrary(): void {
    this.add.rectangle(94, 262, 150, 260, 0x0f172a, 0.82).setStrokeStyle(2, 0x38bdf8).setDepth(10);
    this.add.text(94, 150, "碎片库", {
      fontSize: "20px",
      color: "#e0f2fe",
      fontStyle: "bold"
    }).setOrigin(0.5).setDepth(11);
    this.librarySlots = this.words.map((_, index) => {
      const text = this.add.text(48, 184 + index * 39, `${index + 1}. ____`, {
        fontSize: "18px",
        color: "#94a3b8"
      }).setDepth(11);
      return text;
    });
  }

  private spawnFragments(): void {
    const positions = [
      [348, 268], [520, 232], [690, 304], [422, 402], [620, 446]
    ];
    this.fragments = this.words.map((word, index) => {
      const [x, y] = positions[index];
      const container = this.add.container(x, y).setDepth(7);
      const bg = this.add.rectangle(0, 0, 118, 46, 0x312e81, 0.9).setStrokeStyle(2, 0xa5b4fc);
      const brokenText = this.add.text(0, 0, this.makeBrokenWord(word.word), {
        fontSize: "22px",
        color: "#c4b5fd",
        fontStyle: "bold"
      }).setOrigin(0.5);
      const clearText = this.add.text(0, 0, word.word, {
        fontSize: "24px",
        color: "#fef3c7",
        fontStyle: "bold"
      }).setOrigin(0.5).setVisible(false);
      const repairedMark = this.add.text(44, -25, "OK", {
        fontSize: "15px",
        color: "#bbf7d0",
        backgroundColor: "#166534",
        padding: { x: 5, y: 3 }
      }).setOrigin(0.5).setVisible(false);
      container.add([bg, brokenText, clearText, repairedMark]);
      return { word, container, brokenText, clearText, repairedMark, x, y };
    });
  }

  private makeBrokenWord(word: string): string {
    return word
      .split("")
      .map((letter, index) => (index % 2 === 0 ? letter : "□"))
      .join("");
  }

  private createLensVisuals(): void {
    this.dimOverlay = this.add.graphics().setDepth(40).setVisible(false);
    this.lens = this.add.graphics().setDepth(41).setVisible(false);
    this.lensRing = this.add.graphics().setDepth(42).setVisible(false);
    this.lensPrompt = this.add.text(WORLD_WIDTH / 2, 52, "按 L 打开透镜，修复语义碎片", {
      fontSize: "20px",
      color: "#fde68a",
      backgroundColor: "#0f172acc",
      padding: { x: 12, y: 8 }
    }).setOrigin(0.5).setDepth(45);
    this.p1InputText = this.add.text(WORLD_WIDTH / 2, 545, "输入：", {
      fontSize: "20px",
      color: "#f8fafc",
      backgroundColor: "#0f172acc",
      padding: { x: 12, y: 8 }
    }).setOrigin(0.5).setDepth(45).setVisible(false);
  }

  private toggleLens(): void {
    if (this.phase !== "p1_lens_repair") return;
    this.lensActive = !this.lensActive;
    this.typedInput = "";
    this.setStatus(this.lensActive ? "透镜已打开。覆盖碎片后直接键入单词并回车。" : "透镜已关闭。");
    this.updateLens();
  }

  private updateLens(): void {
    if (this.phase !== "p1_lens_repair" || !this.dimOverlay || !this.lens || !this.lensRing) {
      return;
    }

    const pointer = this.input.activePointer;
    this.dimOverlay.clear().setVisible(this.lensActive);
    this.lens.clear().setVisible(this.lensActive);
    this.lensRing.clear().setVisible(this.lensActive);
    this.p1InputText?.setVisible(this.lensActive && Boolean(this.activeFragment));

    if (!this.lensActive) {
      this.fragments.forEach((fragment) => {
        if (!fragment.word.repaired) fragment.clearText.setVisible(false);
      });
      this.activeFragment = undefined;
      return;
    }

    const radius = 76;
    this.dimOverlay.fillStyle(0x020617, 0.62);
    this.dimOverlay.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.lens.fillStyle(0xe0f2fe, 0.16);
    this.lens.fillCircle(pointer.x, pointer.y, radius);
    this.lensRing.lineStyle(4, 0xfacc15, 0.95);
    this.lensRing.strokeCircle(pointer.x, pointer.y, radius);
    this.lensRing.lineStyle(1, 0xfef9c3, 0.9);
    this.lensRing.strokeCircle(pointer.x, pointer.y, radius - 10);

    const active = this.fragments.find((fragment) => {
      if (fragment.word.repaired) return false;
      return Phaser.Math.Distance.Between(pointer.x, pointer.y, fragment.x, fragment.y) < radius;
    });
    this.activeFragment = active;
    this.fragments.forEach((fragment) => {
      const visible = fragment.word.repaired || fragment === active;
      fragment.clearText.setVisible(visible);
      fragment.brokenText.setVisible(!visible);
    });

    if (this.p1InputText) {
      const target = active ? `目标：${active.word.zh} | 输入：${this.typedInput || "_"}` : "透镜覆盖碎片后输入单词";
      this.p1InputText.setText(target);
      this.p1InputText.setVisible(true);
    }
  }

  private handleKeyDown(event: KeyboardEvent): void {
    if (event.key.toLowerCase() === "l") {
      this.toggleLens();
      return;
    }
    if (this.phase !== "p1_lens_repair" || !this.lensActive || !this.activeFragment) {
      return;
    }

    if (event.key === "Backspace") {
      this.typedInput = this.typedInput.slice(0, -1);
      this.updateLens();
      return;
    }

    if (event.key === "Enter") {
      this.submitLensInput();
      return;
    }

    if (/^[a-zA-Z]$/.test(event.key)) {
      const key = event.key.toLowerCase();
      const target = this.activeFragment.word.word;
      const expected = target[this.typedInput.length];
      if (key === expected) {
        this.typedInput = (this.typedInput + key).slice(0, 12);
      } else {
        this.showError("输入不正确，请从当前碎片单词重新匹配。");
        this.typedInput = key === target[0] ? key : "";
      }
      if (this.activeFragment && this.typedInput === this.activeFragment.word.word) {
        this.repairFragment(this.activeFragment);
        return;
      }
      this.updateLens();
    }
  }

  private submitLensInput(): void {
    if (!this.activeFragment) return;
    if (this.typedInput === this.activeFragment.word.word) {
      this.repairFragment(this.activeFragment);
      return;
    }
    this.showError("输入不正确，保持透镜覆盖后重试。");
    this.typedInput = "";
    this.updateLens();
  }

  private repairFragment(fragment: Fragment): void {
    fragment.word.repaired = true;
    fragment.word.collected = true;
    fragment.container.setAlpha(1);
    fragment.repairedMark.setVisible(true);
    fragment.brokenText.setVisible(false);
    fragment.clearText.setVisible(true);
    const index = this.words.indexOf(fragment.word);
    this.librarySlots[index].setText(`${index + 1}. ${fragment.word.word}`);
    this.librarySlots[index].setColor("#bbf7d0");
    this.typedInput = "";
    this.activeFragment = undefined;
    this.refreshHud();

    if (this.words.every((word) => word.repaired)) {
      this.completeMission();
    } else {
      this.setStatus("碎片已收录，继续修复剩余语义碎片。");
      this.updateLens();
    }
  }

  private completeMission(): void {
    this.phase = "completed";
    this.lensActive = false;
    this.dimOverlay?.setVisible(false);
    this.lens?.setVisible(false);
    this.lensRing?.setVisible(false);
    this.p1InputText?.setVisible(false);
    this.lensPrompt?.setText("任务完成");
    this.door.setFillStyle(0x16a34a);
    this.door.setStrokeStyle(5, 0xbbf7d0);
    this.doorCracks.forEach((line) => line.setVisible(false));
    this.doorLabel.setText("完整港口大门").setColor("#dcfce7");
    this.setStatus("港口大门修复完成！");
    this.refreshHud();
    this.showModal("任务完成", ["港口大门修复完成！"], [
      { label: "完成", onClick: () => this.closeModal() }
    ]);
  }

  private showModal(
    title: string,
    lines: string[],
    actions: Array<{ label: string; onClick: () => void }>
  ): void {
    this.closeModal();
    const overlay = this.add.rectangle(WORLD_WIDTH / 2, WORLD_HEIGHT / 2, WORLD_WIDTH, WORLD_HEIGHT, 0x020617, 0.45);
    const panel = this.add.rectangle(0, 0, 430, 230, 0xf8fafc).setStrokeStyle(4, 0x38bdf8);
    const titleText = this.add.text(0, -78, title, {
      fontSize: "26px",
      color: "#0f172a",
      fontStyle: "bold"
    }).setOrigin(0.5);
    const body = this.add.text(0, -24, lines.join("\n"), {
      fontSize: "19px",
      color: "#334155",
      align: "center",
      lineSpacing: 8
    }).setOrigin(0.5);
    this.modal = this.add.container(WORLD_WIDTH / 2, WORLD_HEIGHT / 2, [overlay, panel, titleText, body]).setDepth(100);

    const totalWidth = actions.length * 120 + (actions.length - 1) * 18;
    actions.forEach((action, index) => {
      const x = -totalWidth / 2 + index * 138 + 60;
      const button = this.add.container(x, 72);
      const bg = this.add.rectangle(0, 0, 112, 42, 0xfacc15).setStrokeStyle(2, 0xca8a04);
      const label = this.add.text(0, 0, action.label, {
        fontSize: "18px",
        color: "#1e293b",
        fontStyle: "bold"
      }).setOrigin(0.5);
      button.add([bg, label]);
      this.setCenteredInteractive(button, 112, 42);
      button.on("pointerdown", action.onClick);
      this.modal?.add(button);
    });
  }

  private closeModal(): void {
    this.modal?.destroy();
    this.modal = undefined;
  }

  private setCenteredInteractive(container: Phaser.GameObjects.Container, width: number, height: number): void {
    container.setSize(width, height);
    container.setInteractive({
      hitArea: new Phaser.Geom.Rectangle(0, 0, width, height),
      hitAreaCallback: Phaser.Geom.Rectangle.Contains,
      useHandCursor: true
    });
  }

  private returnTile(tile: LetterTile): void {
    tile.container.setPosition(tile.homeX, tile.homeY);
  }

  private clearCollectibles(): void {
    this.collectContainers.forEach((item) => item.destroy());
    this.collectContainers = [];
  }

  private clearSpellUi(): void {
    this.spellUi.forEach((item) => item.destroy());
    this.spellUi = [];
    this.tiles = [];
    this.slots = [];
    this.clearError();
  }

  private showError(message: string): void {
    this.clearError();
    this.errorText = this.add.text(WORLD_WIDTH / 2, 144, message, {
      fontSize: "18px",
      color: "#fecaca",
      backgroundColor: "#7f1d1dcc",
      padding: { x: 12, y: 8 }
    }).setOrigin(0.5).setDepth(60);
    this.time.delayedCall(1800, () => this.clearError());
  }

  private clearError(): void {
    this.errorText?.destroy();
    this.errorText = undefined;
  }

  private setStatus(message: string): void {
    this.statusText?.setText(message);
  }

  private flashStatus(message: string): void {
    this.setStatus(message);
    this.tweens.add({
      targets: this.statusText,
      alpha: 0.4,
      yoyo: true,
      repeat: 2,
      duration: 90
    });
  }

  private refreshHud(): void {
    const spelled = this.words.filter((word) => word.spelled).length;
    const repaired = this.words.filter((word) => word.repaired).length;
    const collectLine =
      this.phase === "p0_collecting_letters"
        ? `收集：${this.collectedLetters}/${this.totalLetters}`
        : `收集：${this.collectedLetters}/${this.totalLetters || 20}`;
    this.hudText?.setText([
      `阶段：${this.phase}`,
      collectLine,
      `拼词：${spelled}/5`,
      `碎片：${repaired}/5`
    ].join("\n"));
  }

  private installTestHooks(): void {
    window.render_game_to_text = () => JSON.stringify({
      coordinateSystem: "origin top-left, x right, y down",
      phase: this.phase,
      player: this.player ? { x: Math.round(this.player.x), y: Math.round(this.player.y) } : null,
      collectedLetters: this.collectedLetters,
      totalLetters: this.totalLetters,
      currentWord: this.words[this.currentWordIndex]?.word ?? null,
      spelled: this.words.filter((word) => word.spelled).map((word) => word.word),
      lensActive: this.lensActive,
      activeFragment: this.activeFragment?.word.word ?? null,
      typedInput: this.typedInput,
      repaired: this.words.filter((word) => word.repaired).map((word) => word.word),
      door: this.phase === "completed" ? "repaired" : "broken",
      elapsedMs: Math.round(this.elapsedMs)
    });
    window.advanceTime = (ms: number) => {
      this.elapsedMs += ms;
      this.update(0, ms);
    };
  }
}
