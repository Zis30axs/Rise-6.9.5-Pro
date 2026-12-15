# 未读之城 / Unread City

面向 SillyTavern 的私人、可扩展人生模拟世界工程。源码分模块维护，交付时将基础卡、世界书和沉浸式前端脚本封装成 **一张 Character Card V2 PNG**。

游戏手机源码在 `src/frontend/phone/`，不需要相邻手机仓库或手机扩展。本项目供本人私用，目标包含手机上的 TauriTavern；记录版本便于维护，不设置额外的版本门槛；不建立公开 SDK 或第三方插件生态。

## 存档与个人天赋

新版一律以新档为准，不维护旧档迁移或兼容；不主动删除旧档。

从底栏「天赋」或「我 → 身心 → 天赋树」打开当前主角的星图。初始 4 点，最多 12 点；个人经历和已结算的出色行动可以带来新点数，只有玩家能分配或收回。重置不重发奖励，也不清空本日、本周用量。日常决议保留在右上角更多菜单中，民族精神继续独立结算。

## 文档导航

- [更新日志](docs/CHANGELOG.md)：按日期记录的开发进展（原 README 顶部的倒序日志原文）。
- [历史档案](docs/history/README.md)：已归档的界面说明、历史验收与历史阶段原文。
- [AGENTS.md](AGENTS.md)：工程记忆入口，开工前先读 `DeepSeek.md`、`CODEX.md` 和本文件。
- [CODEX.md](CODEX.md) / [DeepSeek.md](DeepSeek.md)：工程决策与模型协作说明。

## 本地运行

开发需要 Node.js 24、npm 和 Python 3.10+。在项目根目录执行：

```bash
npm install
npm run dev
```

打开开发服务给出的本地地址，使用浏览器演示模式。演示模式可以检查布局、六类面板、状态变化、退出和模拟聊天 A/B 切换；存档只在内存中保留，刷新即清空。它不代表已经连接 SillyTavern 或真实模型。

## 构建 Lite 与 Tauri 角色卡

```bash
npm run lite:build
```

交付桌面 `dist/unread-city-lite.png`（标准 `tEXt`）、移动端 `dist/unread-city-lite-tauri.png`（无损 `zTXt`），以及两版共用的必装 `dist/unread-city-lite-assets.zip`。`dist/immersive-shell.js` 只作拆包中间文件，不再生成全量内嵌卡。另有可选的附属整合包 `dist/unread-city-extras.zip`。角色卡不携带私人联系人、聊天存档、授权或密钥。

## 玩家安装与进入

1. 在目标酒馆环境准备 [Tavern-Helper（酒馆助手）](https://github.com/N0VI028/JS-Slash-Runner)，确认它能加载角色脚本。游戏手机在卡内，无需另装手机扩展。目标手机的实际兼容性仍需导入检查。
2. 选择对应平台的一张 Lite 卡导入，打开新聊天，按卡内入口安装同次构建的核心素材 ZIP。
3. 按酒馆助手提示授权、启用角色脚本。本卡脚本的数据字段设置为启用，首次执行仍受助手的授权机制控制；启用后会检查助手与当前单人聊天，满足条件时自动进入。
4. 退出后使用脚本按钮 **“进入未读之城”** 重新打开全屏界面；使用 **“恢复原生界面”** 或界面内退出入口回到原生聊天。
5. 使用模型叙事前，在 SillyTavern 选择 **Chat Completion（聊天补全）** 并连接模型；桥接检查的 `mainApi` 值为 `openai`，它表示酒馆的聊天补全接口类别，不要求模型供应商必须是 OpenAI。

普通正文的最新一轮可以在对话区或全文回看中点「重写本轮」。使用原玩家输入和该轮开始前的存档重新生成，成功后替换原回复和整轮结算；生成失败保留原进度。继续推进存档后，上一轮不能重写。旧存档从更新后的第一条新正文开始支持此功能。

在主角选择器点「导入酒馆 Persona」，确认后可在同档加入第五位主角，从神田川沿岸的单身公寓开始。游戏只保存确认的 Persona 名字、描述和可用头像，之后切换酒馆 Persona 不会改写游戏角色。原四位主角及其个人进度保持不变。

点击“手机”可以看当前主角的消息，点人物名片可进对应会话。关着手机也能收信；打开会话才标为已读。发信与“让对方回复”分开。新手机不接管已安装的旧扩展，也不会读取或迁移只保存在旧手机里的私聊、论坛帖子和相册。新版尚未重新构建、导入或通过真机验收。PNG 使用标准 V2 元数据承载脚本。普通 PNG 查看器和未安装酒馆助手的酒馆不会因此获得脚本执行能力；“单张 PNG”携带本项目界面和手机应用，但不安装酒馆、酒馆助手或配置模型服务。当前支持单人角色聊天；现有编解码器只维护 V2，重新嵌入时会移除旧 `chara` / `ccv3` 元数据。本项目前端打包不从 CDN 加载 Vue 或界面素材。酒馆助手本身的安装、依赖与上游 CDN 路径属于另一层，不能由此宣称整个运行环境可完全离线。

## 当前关键决定

- **找人物与住户去向**  二维地图把在场名单和其他住户分开。住户有可见去向时，点地名可定位到对应地图标记，校园楼内会注明具体房间。输入姓名还可查到当时的校园活动和公开值班安排。日程提示不会添加现场人物，也不会提前显示赴约地点。已加为联系人的剧情人物按已记录的停留时间显示，过期后撤下定位。
- **三校暑期**  游戏内每年 7 月 21 日至 8 月 31 日暂停三所高中的常规课表，校舍开放时仍有社团活动和教职员值班。遥奈在非节假日的周一、二、四、五 09:00–11:30 到月之森体育馆练羽毛球。没有排班的住户上午可在家遇见，既有外出、休息、直播、临时行程和实际赴约仍按各自的时间生效。

- **可选附属整合包**：MyGO 与 Ave Mujica 十人的 94 套 Live2D 服装和立体沙盘共用一个 `unread-city-extras.zip`，上限 100,000,000 字节。在“更多选项 → 叙事与界面设置 → 附属素材”中选择一次即可安装，两项可以分别启停和移除。已有对应版本的单项 ZIP 也可从同一入口安装。小说立绘根据权威游戏环境稳定选择服装；实际装载成功的在场人物才进入独立衣着上下文，不修改世界书或增加模型请求。来源、数量、安装机制、状态隔离、验证与限制详见 [扩展包说明](integration/live2d-ensemble/README.md)。本轮本地定向测试、构建与受控浏览器检查不代表真实酒馆对话或 TauriTavern 真机验收；未运行 CI/Agent Edition。
- **图片搜索** 在「更多选项 → 叙事与界面设置 → 图片搜索」中选择 [Fathom Search](https://fathomsearch.xyz/docs)、[Tavily](https://docs.tavily.com/documentation/api-reference/endpoint/search) 或[自定义接口](src/frontend/phone/README.md#在线配图)，点「保存并使用」。Xitter 和短视频只向选定服务搜图，未配置、请求失败或没有可加载的图片时使用原有必应搜索。服务设置和各自的密钥仅保存在当前标签页。保存不发请求，点「测试搜图」会直接查询一次“城市公园”，可能消耗额度。
- **正文与辅助模型**：正文（含写入小说的突发事件）始终使用酒馆当前聊天补全模型及预设。在状态页的「辅助模型」设置 Xitter、短视频、短信、手账和七日回顾等的来源，可跟随酒馆或自选 OpenAI Chat Completions / Responses API。旧自定义地址和模型会保留，请重新选择自定义模式；旧正文预设不再注入。密钥只保留在当前标签页。长期记忆整理可以单独启用并跟随同一辅助模型，已有档案不受影响；可选向量检索仍用 Embedding API。
- **TauriTavern 大卡导入（2026-10-19）**：当时的 Tauri 导入压缩版 PNG（35.20 MB），仅把角色元数据由 `tEXt` 转为标准 `zTXt` 无损压缩，解压后原文逐字节相同；已在 iPhone 16 / TauriTavern `dev (223be954afa7)` 上验证可正常导入使用。
- **远程加载优化（2026-10-19）**：角色按需加载，首页只下载摘要；缓存命中时只返回 330 字节。角色列表由约 65 MB 降至约 4.5 KB。
- **旧手机与剧情联动（历史验收，2026-10-17）**：NPC 用稳定 ID 对应真实手机联系人；剧情空间 ID 为头像文件名与聊天 ID 的 SHA-256；当前范围为剧情收件 + 已读回传；手机 TauriTavern 真机仍需导入检查。
- **日常活动程序结算（2026-10-18）**：整理书桌、温习、自习、浏览书架、长椅休息点击后由程序直接结算并保存，不再自动填入对话或覆盖草稿；床铺三档（短休 15–30 分钟、中休 1–2 小时、长休 7–9 小时）与学习三档（短时 15–30 分钟、中时 1–2 小时、长时 2–4 小时）均在区间内随机确定一次整数分钟。
- **界面与地图**：只有小说模式；地图默认二维，出行、看人、进店都在二维地图里完成。3D 沙盘是可选附加包，启用附属整合包中的立体沙盘后，地图上出现“立体”按钮。

- **沿途动画**  素世、祥子、玲奈子和艾玛出门时全屏播放行程动画。可跳过动画，沿用原线路抵达。步行看侧身，抵达看正面。骑车、坐公交、搭轨道交通和乘飞机都有对应画面。八位路人会随地点、日期和天气出现在沿街店铺、站台和机场。剧情连续前往多个地点时，保存成功后按顺序显示各段行程。
- **沿途偶遇**  已内置高松灯、千早爱音、椎名立希、要乐奈、若叶睦、三角初华、八幡海铃、祐天寺若麦和花园多惠的正侧图。手动出行时可点人物或气泡，决定是否上前搭话。九个人都有自己的招呼和不同视角的反应。步行和骑行时，她们也可能主动叫住你，每段最多一次。乘车时只在上车前或下车后点人搭话。改道前会显示新地点和全程用时，也可继续赶路。可在「叙事与界面设置」里更换本机图片。

- **海外地图**：北京、巴黎和加州的部分旧图钉新增就餐、参观、散步或短工。羽田新增飞往伦敦希思罗的航班和前往莫斯科谢列梅捷沃的联程航班；到达后按地图逐段接驳，伦敦与莫斯科可在二维地图游玩。地点卡显示可做的活动，活动用当地营业时间、日元和原有体力结算；这些时间与金额是游戏设定。

- **海外住宿**：北京站、希思罗、戴高乐、白俄罗斯站和旧金山机场附近有旅馆。到前台确认付费后，手机通知提供房间与退房时间；住客可经二维户型图进客房和浴室。住宿属于当前主角；退房后客房不再开放。

## 运行与恢复机制

全屏 Shell 覆盖原生聊天，Tavern-Helper Bridge 负责识别当前聊天、读写状态、调用叙事生成和订阅切换事件。退出会清理挂载与会话监听，恢复原生滚动与焦点。世界权威状态使用聊天变量 `unread_city`，持久化依赖酒馆助手；模型生成结果不直接写入原生聊天楼层。取消会使本次结果失效并尝试按生成 ID 停止请求，但上游生成仍可能继续。

## 验证

```bash
npm run check
npm run test
npm run test:e2e
python scripts/validate_card.py
python -m unittest discover -s tests -v
```

首次运行端到端浏览器检查可能需要安装浏览器：

```bash
npx playwright install chromium
```

也可使用已安装的 Google Chrome。PowerShell 中指定浏览器通道后运行：

```powershell
$env:PLAYWRIGHT_CHANNEL = 'chrome'
npm run test:e2e
```

不设置 `PLAYWRIGHT_CHANNEL` 时，默认使用 Playwright 的 Chromium。

## 目录与维护

```text
src/
  card.json                 # 用户维护的 V2 基础卡；不由前端构建覆盖
  worldbook/*.json          # 构建时合并的世界书
  schemas/                  # 原有内部协议草案
  modules/campus/           # 正式校园机制预留
  runtime/                  # P0/P1 确定性状态转换
  frontend/                 # Vue 3 + TypeScript 界面、Bridge 与生命周期
assets/                     # 封面及本地资源
scripts/
  build_card.py             # 标准库构建；可选嵌入单文件前端
  build_lite_release.py      # 从单脚本拆出 Lite 离线资源
  card_codec.py             # V2 PNG 元数据编解码
  inspect_card.py            # 检查产物摘要
  validate_card.py           # 基础结构校验
tests/                      # 前端、运行时、PNG 打包回归
dist/                       # 可重新生成的本地输出，不作为源码提交
```

源码仓库可以保持私有，但 PNG 中包含可提取的 JavaScript、界面资源、世界书和角色卡数据；压缩打包不能保证源码逻辑保密。密钥、个人环境和聊天存档不进入卡片。新版不携带 ST-iPhonie 的源码或生成包。卡内第三方美术和模型仍受各自的许可限制（例如月读舞台模型仅作私用展示）；拆包或换成自有界面不产生再分发授权。

格式与依赖参考：[Character Card V2](https://github.com/malfoyslastname/character-card-spec-v2/blob/main/spec_v2.md)、[Tavern-Helper 源码](https://github.com/N0VI028/JS-Slash-Runner)、[SillyTavern 角色设计](https://docs.sillytavern.app/usage/core-concepts/characterdesign/)。

## 本机扩展与工作范围

扩展安装与源码维护分开，清单记录在 [`integration/extensions.json`](integration/extensions.json)。2026-10-17 核对到的本机状态如下，版本仅作维护快照：

| 组件 | 源码 / 来源 | 本机安装 |
| --- | --- | --- |
| 本角色卡与 Shell | `D:\.study\cc` | 构建后以 PNG 导入酒馆 |
| SillyTavern 1.18.0 | [SillyTavern](https://github.com/SillyTavern/SillyTavern) | `D:\SillyTavern` |
| ST-iPhonie 0.7.83-fish-mobile.5 | `D:\.study\ST-iPhonie`；[本人 Fork](https://github.com/Zis30axs/ST-iPhonie) | `D:\SillyTavern\data\default-user\extensions\ST-iPhonie` |
| Tavern-Helper 4.9.1 | [官方仓库](https://github.com/N0VI028/JS-Slash-Runner) | `D:\SillyTavern\public\scripts\extensions\third-party\JS-Slash-Runner` |

上表是旧版安装快照。新版手机的开发、运行与世界存档均不借用旧扩展；仍需 Tavern-Helper 提供角色脚本生命周期和聊天变量。详见 [游戏手机维护说明](src/frontend/phone/README.md)。
