# P0 + P1 港口任务 Demo 开发报告

## 1. 当前项目审计结果

- 当前目录原本是空工作区，仅有 `.omx/` 运行态文件。
- 当前目录不是 Git 仓库，`git status` 返回 `fatal: not a git repository`。
- 未发现已有前端、游戏入口、构建脚本或业务代码，因此不存在旧代码被覆盖风险。
- Phaser 官方安装文档确认可用 `npm create @phaserjs/game@latest` 或 `npm install phaser` 快速开始；本次为避免交互式模板阻塞，采用最小 `Vite + TypeScript + Phaser 3` 工程。
- 本机已有其他项目占用 `localhost:5173`，且 `127.0.0.1:5174` 当前被 `/Users/macminim4/Documents/New project/chat` 的情感模拟器占用，因此本项目默认开发端口固定为 `127.0.0.1:5175`。

## 2. 本次实现计划

- 新建最小可运行 Web 游戏工程。
- 用本地配置维护 5 个固定单词数据。
- 单场景实现港口主线：开始界面、港口、问号接任务、P0 字母收集与拖拽拼词、P1 透镜修复碎片、任务完成。
- 不实现登录、后端、真实背包、语音、P2、多关卡、商城、复杂美术和移动端适配。

## 3. 实际新增 / 修改文件列表

新增：

- `.gitignore`
- `index.html`
- `package.json`
- `package-lock.json`
- `tsconfig.json`
- `progress.md`
- `src/main.ts`
- `src/style.css`
- `src/data/words.ts`
- `src/scenes/PortDemoScene.ts`
- `docs/P0_P1_PORT_DEMO_REPORT.md`

生成但不建议提交：

- `node_modules/`
- `dist/`
- `output/`

修改已有文件：

- 无。当前工作区原本没有业务源码。

## 4. 已完成功能清单

P0：

- 标题界面与开始入口。
- 港口场景、玩家矩形角色、WASD 移动。
- 破损港口大门与黄色问号任务点。
- 点击问号后弹出任务窗口。
- 取消 / 接取任务按钮。
- 接取后生成 20 个散落字母。
- 点击字母收集，HUD 显示收集进度。
- 收集完成后进入按顺序拼词流程。
- 支持拖拽字母到拼写框。
- 拼错时错误字母回到底部，正确位置保留。
- 拼对显示英文、中文释义、词性。
- 已完成 `gate -> port -> ship -> dock -> safe` 五词流程。

P1：

- P0 完成后生成 5 个破碎语义碎片。
- 按 `L` 打开 / 关闭透镜。
- 透镜跟随鼠标移动，透镜外暗化。
- 透镜覆盖碎片时显示完整英文。
- 键盘输入对应单词后收录到左侧碎片库。
- 输入错误给轻量反馈，不清空流程。
- 5 个词全部收录后显示“港口大门修复完成！”。
- 港口大门从破损红色状态变成完整绿色状态。

## 5. 未做功能清单

- 登录、个人小屋、大地图、邮箱、后端数据库、云存档。
- 真实背包系统、AI 语音识别、语音合成。
- NPC 完整对话树、P2 词典学习、填词练习、多关卡。
- 商城、等级成长、复杂数值系统。
- 复杂美术、复杂动画、移动端专项适配、多人功能。

## 6. 验收命令

```bash
npm install
npm run dev
npm run build
```

本地启动后打开：

```text
http://127.0.0.1:5175/
```

如 5175 被占用，可临时改端口：

```bash
npm run dev -- --port 5176
```

## 7. 手动验收步骤

1. 执行 `npm install`。
2. 执行 `npm run dev`。
3. 打开 `http://127.0.0.1:5175/`。
4. 点击“开始任务”进入港口。
5. 点击黄色问号，确认出现任务弹窗。
6. 也可以用 `WASD` 移动角色探索港口。
7. 点击“取消”，确认弹窗关闭；再次点击问号并点击“接取”。
8. 点击场景中 20 个散落字母，确认左上角收集进度变化到 `20/20`。
9. 进入拼词阶段后，按当前词目标拖拽字母到拼写框。
10. 故意放错一个字母，确认错误字母回到底部且正确位置保留。
11. 依次拼完 `gate`、`port`、`ship`、`dock`、`safe`。
12. 进入 P1 后按 `L` 打开透镜。
13. 移动鼠标让透镜覆盖破碎词，确认能看到完整英文。
14. 输入对应英文单词，确认左侧碎片库收录。
15. 完成 5 个碎片后，确认任务完成弹窗出现，港口大门变成完整绿色状态。

## 8. 已知问题

- Phaser 打包体积超过 Vite 默认 500KB 提示线，这是 Phaser 单包常见提示，不影响运行。
- 当前 UI 是第一版占位美术，交互和流程优先，视觉精细度有限。
- 透镜视觉是 Canvas 近似效果，不是复杂 shader / mask。

## 9. 风险点

- 技术栈冲突：原工作区为空，当前无冲突；后续接入现有项目时需要对齐入口和构建脚本。
- 旧代码破坏风险：当前无旧业务代码；后续如果迁移到真实项目，应只迁移 `src/data/words.ts` 和场景逻辑。
- 资源路径风险：当前不依赖外部图片资源；后续接美术时建议统一放入 `public/assets/` 或 Phaser loader 管理。
- 构建失败风险：已通过 `npm run build`；后续升级 Phaser/Vite/TypeScript 后需要重新验证。
- 状态切换卡死风险：本次用明确阶段控制，并已自动跑通主线；新增分支时要继续保护 `p0_spelling -> p1_lens_repair -> completed`。
- 拖拽浏览器差异：已在 Chromium/Playwright 验证；Safari/Firefox 仍建议手动复测。
- 透镜性能风险：当前只有 5 个碎片和简单图形，性能风险低；如果碎片和特效数量增加，需要重做渲染策略。
- 后续接后端 / 语音：当前词表是本地配置，后续可把 `WordEntry` 映射为接口返回结构；语音输入可接入 P1 输入逻辑，不需要改主流程。

## 10. 回滚方案

如果需要完全回滚本次 Demo：

1. 删除新增源码和配置：
   - `.gitignore`
   - `index.html`
   - `package.json`
   - `package-lock.json`
   - `tsconfig.json`
   - `progress.md`
   - `src/`
   - `docs/P0_P1_PORT_DEMO_REPORT.md`
2. 删除生成目录：
   - `node_modules/`
   - `dist/`
   - `output/`
3. 当前目录不是 Git 仓库；如果后续要继续开发，建议先单独开 Git 分支或初始化仓库后再提交。

## 11. 自测记录

- `npm install`：通过，0 vulnerabilities。
- `npm run build`：通过，仅 Vite chunk size warning。
- Playwright 完整主线自动验收：通过。
- 最终状态证据：`phase=completed`，`collectedLetters=20/20`，`spelled=[gate, port, ship, dock, safe]`，`repaired=[gate, port, ship, dock, safe]`，`door=repaired`，控制台错误为空。
