# 可选 Live2D 扩展包

对应 issue #86，开发基线 `c58239e`，目标分支 `lite`。2026-11-10 的本地实现与验证记录；Draft PR，不自动合并。

## 当前安装与回退

`assets/live2d-ensemble/unread-city-live2d.zip` 是独立、可选的素材包。角色卡仍使用原来的必需 `unread-city-lite-assets.zip`。运行时代码随新卡提供，新模型字节仅位于可选 ZIP。

进入《未读之城》后，打开“更多选项 → 叙事与界面设置”，打开「Live2D 素材」，点击“安装 Live2D 素材 ZIP”并选择本分支提供的扩展 ZIP。安装后可在同处更换、停用、启用或移除。关闭设置会收起这些控件，已开始的导入由父页面继续处理。

未安装、停用、移除或当前模型失败时，保留原 PNG/表情差分和原有素世 Live2D；不增加衣着提示词。全包先逐项验证 SHA-256，再写入唯一激活记录；失败不替换旧激活记录。未激活的暂存内容以内容哈希存储，不能覆盖不同内容。重进逐项验证持久化数据；渲染前再次验证当前模型数据。只为当前服装创建 Blob URL，卸载释放其纹理和 URL，沿用 30 FPS、隐藏暂停/释放。

## 旧版 MyGO + Ave Mujica 服装（历史）

| 人物 | 有效服装 |
| --- | ---: |
| 高松灯 | 16 |
| 千早爱音 | 15 |
| 要乐奈 | 13 |
| 长崎素世 | 14 |
| 椎名立希 | 16 |
| 丰川祥子 | 4 |
| 若叶睦 | 4 |
| 三角初华 | 6 |
| 八幡海铃 | 4 |
| 祐天寺若麦 | 2 |
| 合计 | 94 |

ZIP **54,248,815 字节（约 51.74 MiB）**，1931 个去重数据资源，解压资源总计 125,707,695 字节。SHA-256：`8ff79b83b28ccf2ff124905c93095c048d5a77aaeddfcbbc0b814cf231eb0147`。

MyGO 实有 74 个服装目录及 5 个共享资源目录，与其 README 数量一致。Ave 源实有 21 个模型目录，其中 `018_sumimi` 不属目标十人；目标五人实有 20 套，比 README 声称的 46 套少 26 套。初华有帽/无帽模型均保留。

素世冬季校服 `.moc` 与核心包完全相同，复用核心包现有贴图、动作与表情，不重复加入 ZIP。`039_live_event_297_ur` 的源索引引用了不存在的 `angry04.exp.json`、`smile06.exp.json`；保留其有效模型、贴图、动作与其余表情，规范化时去掉这两个失效引用，运行时仅选择本人确实存在的表情。没有丢弃这套服装。细目见 `inventory.json`。

## 来源与复现

- MyGO：`https://github.com/U1s1-king/dsh-live2d-mygo`，提交 `ff1072895d1ea52ed39271a1ed982d305a9188a6`。
- Ave：`https://github.com/U1s1-king/dsh-live2d-avemujica`，提交 `5da138eee99d87854181e78cc75fd9394894b5dc`。
- 上游称素材提取自 Bandori；未提供明确的素材再分发许可证，本记录不替上游授予授权。沿现有私有仓库交付。

构建仅读取固定提交的模型数据，不执行上游 JavaScript、安装 DSH 插件或使用 CDN。构建器校验固定 HEAD 与工作树、Cubism 2 文件头、贴图及 JSON，限制引用在已跟踪模型树内，然后压平为 ASCII 文件名并按 SHA-256 去重。

```text
python scripts/build_live2d_extension.py --mygo <本地固定版本仓库> --ave <本地固定版本仓库>
python scripts/verify_live2d_extension.py
```

`appearance-review.txt` 的名称、颜色和款式先核对实际贴图，随后核对 94 套实际渲染图。只记录能确认的外观；活动编号不进入叙事，也不代表世界中发生了原作活动。`outputs/live2d-ensemble/browser/contact-*.jpg` 是人工复核用的接触表。

## 换装状态与叙事

按 `ShellModel.memoryScope` 的聊天身份隔离，使用兼容旧存档的本地键 `unread-city-live2d-wardrobe-v1:<session>` 保存人物、服装 ID、环境触发值和包版本。未启用包时不读写此状态，不修改 `WorldState` 或世界书。停用后记录休眠；重新启用沿用相同环境的选择。

选择由权威游戏日期、六小时时段、实际地点/房间、季节、`resolveWeather`、已知活动和小幅稳定人物偏好加权；同一聊天/人物/环境确定性抽取。服装类别权重归一，避免数量多的舞台服挤掉少量便服。主角个人存档提供其实际房间与活动；NPC 不借用玩家活动。只有现有现场名单内的人物和当前主角可以选择，离场人物不更新。演出倾向要求实际场地、已登记且到时的演出和成员资格；仅在 Livehouse 旁边不算演出。

同一服装状态交给单人阅读、NPC 立绘与赴约双人舞台，原有在场、邀约、视角和历史回看判断保留。确认状态只在当前渲染实例成功后建立，不持久化；重进先重新装载。切换环境、资源失败、卸载或禁用后，旧确认不再进入提示词。

正常主叙事调用独立追加“当前可见衣着”，与 Tavern、Chat Completions、Responses 的既有公共 system prompt 接线共用；不增加请求。只含现场且已确认人物，未确认身份不输出姓名，不含异地人物、资源文件名或算法。请求内同一人物旧静态 outfit 字段同步替换，避免与动态衣着矛盾；不修改世界书。手机回复、人物建档与自主短信不使用新增衣着指令。

## 验证与范围

- `verify_live2d_extension.py`：94 个索引、1931 项资源、全部哈希/本地引用、核心素世复用通过。
- 定向 Vitest：身份、未安装零影响、天气/活动权重、稳定性、持久化、装载确认与撤销、异地人物过滤、三种叙事通道、资源租约及原有赴约判断。精确数量见最终 `outputs/live2d-ensemble/verification.json`。
- `vue-tsc --noEmit` 与直接 Vite 生产构建通过；未运行 npm 的跨仓库前后置脚本。
- `node scripts/check_live2d_browser.mjs` 使用本地 Vite + 无头 Edge 的独立受控页面：逐个装载 94 套真实模型，等待非空可见像素并保存图像；单人、双实例并行、1440×900 / 390×844 / 320×568、ZIP 安装/刷新重进/停用/移除、坏包/缺成员保留旧激活、聊天 iframe 移除后父页面安装可用（旧版安装入口的历史验收）、无外部请求。双实例使用同一素世模型，专门验证纹理隔离；不是一次真实邀约剧情。
- 基线对比：必需 ZIP 的 236 项资源逐项完全相同，前后均为 96,849,821 字节；只因源脚本哈希改变导致清单/ZIP 哈希改变。当前脚本文件增加 29,049 字节。完整 PNG 增加 39,812 字节；Tauri 压缩 PNG 增加 8,747 字节。见 `base-comparison.json`。

未运行真实 SillyTavern 端到端对话、真实 LLM、物理 TauriTavern/iPhone、GitHub Actions/CI 或 Agent Edition；受控父页面/iframe 检查不冒充完整原生酒馆验收。模型逐套静态显示与开心表情已验证，不宣称穷举每套所有动作/表情或长时间 GPU 压力测试。


## 纯田真奈追加（2026-12-23）

从原 Ave Mujica 上游固定提交 `5da138eee99d87854181e78cc75fd9394894b5dc` 的 `assets/model/018_sumimi` 追加纯田真奈的 sumimi 演出服，不执行任何上游代码。2 张原始贴图、Cubism 2 模型、物理、27 组动作及 9 个表情均完整保留；仅将表情索引中的 `mana_` 前缀规范化为当前衣橱可识别的表情名。上游未给出明确素材再分发许可，继续标明来源。

基于已包含 Poppin’Party 的 124 套素材追加，原素材按 SHA-256 保持不变。可选 ZIP 现含 16 人、125 套衣装、2490 项资源，大小 68,100,341 字节；本次更新需匹配新卡的 Live2D 清单重新安装可选包。

复现：`python scripts/import_mana_live2d.py <固定版本 Ave 上游 checkout>`，然后 `python scripts/verify_live2d_extension.py`。


## 邦多利居民补齐（2026-12-24，历史中间构建）

保留原 125 套模型及 2490 个原资源的逐字节内容；新增弦卷心、仓田真白、广町七深、丸山彩、上原绯玛丽、凑友希那、朝日六花、户山明日香、仲町阿拉蕾、宫永野乃花和薇欧拉 11 人共 12 套常服/校服，现为 27 人 137 套衣装。具体源提交、PET 模型包 SHA-256、选取衣装及实际计数见 `assets/live2d-ensemble/residents-import.json`。

- 七位手游成员取自原 DSH 同作者固定提交。明日香、阿拉蕾、野乃花、薇欧拉取自 [BANDORI-PET-REV](https://github.com/HELPMEEADICE/BANDORI-PET-REV) 文档指向的 [ModelScope 模型仓库](https://modelscope.cn/datasets/HELPMEEADICE/BanG-Dream-Live2D) 的对应 zst 包，只读取已核验哈希的模型数据。此中间构建未包含月岛麻里奈和家属。
- 三位 Our Notes 角色是 Cubism 5 MOC3，复用项目辉夜舞台既有的 Cubism Core 5.1.0 与 Pixi Cubism4 适配器。保留原 MOC、动作、表情、物理；新版 2048px 贴图等比缩至 1536px，减少移动设备显存与包大小。新增纹理优先以无损 WebP 存储（像素逐一比较），旧 125 套未重新编码。既有 Cubism2 路径不变。
- ZIP 84,034,596 字节，3,193 项资源；实际沙盘包 10,160,373 字节。即使所有 7 个阅读字体进入附属包，合计仍在 100,000,000 字节以内。
- 复现：固定版本 DSH checkout 保持 `hhw`、`morfonica`、`pastelpalettes`、`afterglow`、`roselia`、`ras` 子目录；PET 四个已核验的 zst 保持原名，运行 `python scripts/import_bandori_residents_live2d.py <sources>`（需要 Pillow、zstandard）。然后 `python scripts/verify_live2d_extension.py`。上游模型版权仍归原权利人，项目未提供素材再分发授权，不用于商业用途。
- 定向 22 项测试、相关 TypeScript 检查、单文件 IIFE 打包、三套真实 MOC3 经 Cubism Core 初始化及几何数据检查通过。未完成真实 WebGL/TauriTavern 渲染或正式发布构建。


## Our Notes 新版与附属包改革（2026-12-24）

当前衣橱有 32 人、62 个衣装模型条目，2,482 项去重资源，ZIP 90,758,916 字节。MyGO 和 Ave Mujica 十人的 94 个旧模型条目由 12 个已核实的 Our Notes 新版条目替换（并非把全部 107 个上游条目都收入当前包）。旧资源的版本记录仍见 Git 历史，初始无附属素材时的素世核心回退不受影响。丰川祥子有春季常服、夏季校服和演出服；其余九位各有春季常服。纯田真奈既保留旧版 sumimi 演出服，也有新版春季常服。清告两套（正装、休闲），瑞穗、美奈美、定治、诗船各一套真实 still 模型，仅有原始待机动作、无独立表情。三位已经登记的新邦人物和其他已加入的手游成员保留原模型。

来源为 [Haneoka Live2D 查看器](https://live2d.haneoka.org/) 直接提供的模型数据 ZIP。每个文件的 SHA-256、大小、源动作与表情数见 `assets/live2d-ensemble/ournotes-upgrade.json`。新版贴图按比例缩至 1536px（瑞穗保留 2048px），MOC3、原始物理、动作、表情不重绘，不包含上游代码和音频。当前 22 套 MOC3 经 Cubism Core 5.1.0 实例化，可读原始画布、网格与参数，全部 62 套模型引用与 SHA-256 校验通过。22 项衣橱定向测试通过；TauriTavern 真机渲染尚未测试。

唯一可选附属包只包含 Live2D；不再发行沙盘、附属整合 ZIP 或溢出字体 ZIP。核心素材保留全部 7 种阅读字体。旧档不迁移，重新安装当前配套核心包与 Live2D 包。

复现：基于上节的历史中间模型包，先运行 `python scripts/import_mizuho_live2d.py <瑞穗源 ZIP>`，再准备 Our Notes 源 ZIP 和哈希清单 `sources.json`，运行 `python scripts/upgrade_ournotes_live2d.py <sources>`，最后执行 `python scripts/verify_live2d_extension.py`。

## Our Notes 完整衣橱（v4.2.1 后）

- 上游目录：[Our Notes Live2D（Intl）](https://haneoka.org/api/v1/live2d?server=intl)、[模型查看器](https://live2d.haneoka.org/)。目录包含 57 个来源人物及 296 个唯一模型条目（包含舞台高低模、发型、童年和静态差分），不把差分误计为独立服装。`scripts/import_ournotes_catalog.py` 将公开目录数据映射为游戏人物及衣装 ID；现有 22 个精确匹配继续使用离线包，其他 274 个通过原始模型数据按需下载。原有 62 模型的 90.76 MB ZIP 未改变，仍为唯一可选离线包。
- 设置中的完整目录允许按人物提前下载，也支持在主角衣柜选择后下载。素材写入单独 IndexedDB 缓存；完整下载并校验通过后才保存，取消或失败不会更换人物衣装。缓存空间不足时仅保留本次最近下载的两个模型。移除素材会清理新增缓存。
- 只允许 HTTPS Haneoka 对应模型目录中的模型、动作和表情，以及对应的 Live2D 纹理路径；不下载音频、运行时脚本或登录资料。浏览器使用无凭证、无引荐请求。普通自动换装优先已有离线款式；前史、剪影和舞台高低模只供明确选择，不随机投放。新增来源人物不因此注册为常驻 NPC，也不扩充正文世界书。
- 296 是已导入的来源索引数量，不是已下载且真机渲染的数量。首次使用新增模型需要联网；没有将上游所有二进制塞进仓库或发布包。上游单模型描述与 CORS 已抽查，批量获取描述时返回 403，不能宣称全量资源/真机渲染验证通过。
