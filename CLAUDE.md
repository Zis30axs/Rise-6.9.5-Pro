# CLAUDE.md

未读之城（Unread City）：SillyTavern 角色卡（Character Card V2），随卡运行 Vue 3 + TypeScript 全屏前端，依赖 Tavern-Helper（酒馆助手）。目标环境是桌面 SillyTavern 和手机 TauriTavern。主开发分支是 `lite`。

开工只需读本文件。`AGENTS.md`、`CODEX.md`、`DeepSeek.md`、`README.md` 不用通读，改到相关功能时再搜索对应小节。用户当次要求优先；旧文档互相冲突时以日期新的为准。

## 工作规则

- 检查、测试、构建只在用户当次明确要求时运行。没实际跑过的不写“通过”；桌面或模拟结果不算 TauriTavern 真机验收。
- 做界面验收时覆盖 1440×900、1280×800、390×844、320×568。
- 不触发 GitHub Actions 或任何 CI。提交信息带 `[skip ci]`（推送 `lite` 会触发预发行工作流）。
- 不主动用 Agent Edition 自测。被要求时按 `agent-edition/README.md`，不得用简化解析器或直接改存档来假装回复已处理。
- 只交付 Lite 与 Tauri 角色卡，不再生成 200 MB+ 全量卡。主素材包要能传蓝奏云（单文件 100 MB）：进包图片用 `scripts/lossy_webp.py` 的有损 WebP，构建遇到无损 WebP 或包超过 95 MB 会直接失败。
- 不覆盖固定封面 `assets/cover.png`，保留用户对 `src/card.json` 的修改。`素材/` 是投放区，要用的文件复制进 `assets/` 并记录来源。
- 密钥、个人配置、聊天记录不进卡片和仓库。

## 产品约束

- 玩家可见界面只放世界内文字和必要的操作、结果、错误反馈，不出现开发说明、提示词、模型调用或协议术语。
- 源码、世界书、演示页、文档不写日文假名，日文名用中文译名。
- 只有小说模式，没有漫游或任何场景行走。3D 沙盘是可选附加包（`unread-city-sandbox.zip`，默认不加载）：默认二维地图必须功能完整，沙盘只换看地图的方式，不承载独有操作或结算，其代码与素材不进默认加载路径和主素材包。
- 游戏手机在 `src/frontend/phone/` 维护，不接回 ST-iPhonie 的源码、生成包或数据。
- 四位可操作主角（长崎素世、丰川祥子、樱羽艾玛、甘织玲奈子）都不是在读高中生；各自的钱包、手机和私人经历互相隔离。

## 状态与模型

- 唯一权威存档是聊天变量 `unread_city`，不另建存档层。不为旧存档做兼容或迁移，改结构后旧存档读不了也没关系。
- 模型通过 `<world_actions>` 等标签提出行动，由程序校验和结算，任一步不合法则整轮回滚；不执行模型给出的任意状态补丁。正文不能声称发生了存档里没有生效的事。
- 模型回复被程序拒绝时，玩家可在编辑窗口修改原文（或在没有回复时自己写）后重新提交；修改稿走同一套解析和结算，不放宽校验。见 `integration/rejected-reply/README.md`。
- 面板只是快捷方式：玩家用自然语言能做同样的事，两条路走同一套结算。
- 不引入额外裁判模型或第二套时钟。未经要求不新增自动模型请求；打开面板、翻看已有内容、日程到点都不触发生成。
- 不删除原生聊天 DOM，退出路径要能恢复酒馆界面；退出或切换聊天后返回的旧回复不得写入。

## 代码地图

| 位置 | 内容 |
| --- | --- |
| `src/frontend/` | Vue 界面；入口 `main.ts`，挂载与清理在 `lifecycle.ts` |
| `src/runtime/bridge.ts` | Tavern-Helper 接口：存档、生成、会话切换 |
| `src/runtime/model.ts` | `WorldState`、初始状态、状态结算与回合提交 |
| `src/runtime/story-protocol.ts`、`story-actions.ts` | 模型回复解析与行动校验 |
| `src/worldbook/*.json` | 世界书；只合并第一层文件，`insertion_order` 由构建器重写 |
| `src/card.json` | 角色卡基础字段 |
| `scripts/` | 构建与校验，优先用 Python 标准库 |
| `tests/` | Vitest；浏览器用例在 `tests/e2e/` |
| `dist/`、`src/frontend/generated/` | 生成物，不手改 |

## 常用命令

```bash
npm run dev                          # 浏览器演示模式
npm run check                        # 类型检查
npx vitest run tests/<文件>          # 定向测试
npm run test                         # 全部单元测试
npm run check:no-ja                  # 假名扫描
npm run test:e2e                     # 会先构建
npm run lite:build                   # Lite 卡 + Tauri 卡 + 核心素材 ZIP + 沙盘附加包
python scripts/validate_card.py      # 卡片数据校验
```

`npm run build` 的 postbuild 同样会往 `dist/` 写 Lite 产物。产物为 `unread-city-lite.png`（桌面）、`unread-city-lite-tauri.png`（移动端）、`unread-city-lite-assets.zip` 和选装的 `unread-city-sandbox.zip`。

## 按需查阅

| 要找什么 | 位置 |
| --- | --- |
| 单个功能的实现与验收边界 | `integration/<功能>/README.md` |
| 手机数据边界 | `src/frontend/phone/README.md` |
| 邀约赴约、双立绘、Xitter、自然语言结算 | `AGENTS.md` |
| 卡片字段、世界书写法、地点与世界观设定 | `CODEX.md` |
| 法庭与律师、主动短信、手机 CG、立绘范围 | `DeepSeek.md` |
| 酒馆扩展与跨仓库信息 | `integration/extensions.json` |
| 历史决定与更新日志 | `docs/history/`、`docs/CHANGELOG.md` |

## 维护本文件

保持一页左右。只写跨任务长期有效的规则，规则变化时直接改原条目，不追加按日期的记录；功能细节写进对应的 `integration/<功能>/README.md`。
