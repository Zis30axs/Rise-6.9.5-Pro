# Xitter：游戏手机公开网络

当前页面是 `src/frontend/phone/Network.vue`，内部键 `forum`。首页的「校园」按时间展示公开动态，「关注」只显示本人的关注对象；右下羽毛打开写动态。搜索按姓名、昵称、用户名、动态正文和 `#话题#` 本地查找；校园热议按提及话题的实际主帖计数，不把评论、重复标签或休眠账号列入热议。主页的动态、媒体、喜欢及关注数均读当前聊天的记录。

新聊天有爱音与灯各一条开场图文，不向旧存档补帖、补关注或补点赞。主页有对应壁纸就用本人的，没有则按账号稳定抽取公共风景，不借其他人的肖像。主帖可保存可选 `photo` 本地素材键或 `image_search` 公开图片搜索关键词（任意主题，最多100字符；本地素材优先）。玩家仍可选本地图；模型在原有一次手动刷新请求中直接输出关键词，不新增模型调用。评论不配图，不接受模型提交的外链或图片数据。无关键词的旧帖不自动搜索。进入视口时浏览器以原生 Fetch 请求 Bing 图片搜索，解析 HTTPS 缩略图，候选去重、缓存并在图片失效时换图。此实验不使用 ST 代理或搜索 API Key；真实 TauriTavern/ST CORS、CSP 与网络可用性仍需验收，失败保持纯文字。不加载旧论坛。

## 身份与存档

`src/runtime/network-identities.ts` 是固定账号的唯一来源，覆盖符合条件的世界书 `extensions.personId` 和两位原有主角，并登记新闻/机构、固定杂谈和三支乐队。丰川清告、丰川定治与丰川瑞穗通过 `extensions.networkAccount: false` 排除在固定账号名册之外。昵称、用户名、邮箱、头像键均由程序决定。切主角和切聊天时继续使用已有身份。

随机网友与随机发帖继续保留。模型可写一个新路人网名，程序以该网名生成稳定账号 ID、用户名、虚构邮箱与默认头像，通过既有 `phone_app` 事务保存到共享 `protagonists.internet.guests`。重复昵称复用同一身份。关注图保存于同一字段的 `follows`，不会改写联系人关系、私人经历或游戏时钟。

新版帖子、评论、点赞保存于 `protagonists.internet.posts`；缺字段的旧档按空处理。旧论坛原文留在旧扩展，不自动迁入，也不将历史 `me` 认作当前主角。

账号头像/昵称可打开主页；邮箱只作为主页资料展示。关注数和粉丝数来自真实保存的关注关系，不随机补造。CRYCHIC 可查看、可关注，固定休眠；生成解析、写入及热搜各有守卫，不提供激活路径。

## 刷新与知识范围

打开、切页、看主页与关注均不发起模型请求。一次手动刷新仍只调用原有一次生成，统一处理所有账号类别，允许零新帖。用户发帖、评论后的原有回复机制保留。

刷新走专用只读 `WorldPhoneApi.network()`：只给固定公开资料、权威游戏日期/天气和现有纪年表已到发布时间的事件；不传私人短信、正文、日记、家庭生活、记忆摘要或完整世界书。读取纪年表不消费主剧情回执。公开信息仅以文本供模型参考，不要求动态或评论输出 fact 字段，不再校验引用 ID。旧请求中的 fact 被忽略，旧操作回执重放仍兼容；账号权限与休眠限制不变。模型负责新闻内容与公开信息一致。初版未将私人邀约、乐队内部邀请或尚未公开的场地预约自动发布到网络。

## 构建与验证

源码与预览仅用本仓库。`scripts/build_xitter_preview.mjs` 将实际 Vue 页面与合成测试存档打包，`tests/e2e/xitter.spec.ts` 描述四个视口；本轮未运行。头像与壁纸来源见 `assets/network/README.md`。本目录的旧补丁和下述历史验证不适用于新版，不应在开发或构建时应用。

本地定向命令：

```text
node node_modules/vue-tsc/bin/vue-tsc.js --noEmit
node node_modules/vitest/vitest.mjs run tests/network-identities.test.ts tests/xitter.test.js tests/phone-device-settings.test.ts tests/phone-game-clock.test.ts tests/no-japanese.test.ts
node scripts/build_xitter_preview.mjs
node node_modules/@playwright/test/cli.js test --config playwright.xitter.config.ts
```

新版浏览器用例使用正式 Xitter Vue 页面、原解析器和世界事务，夹具单独用浏览器本地存储保留合成进度，生成端以示例回复代替，不使用旧 AppStore、Agent Edition 或真实模型。开发服务中的 `tests/e2e/xitter-preview.html` 可直接试玩这三个页面。覆盖 1440×900、1280×800、390×844、320×568。独立预览不是主小说界面或完整酒馆验收；生产内嵌构建与 Lite 资源检查单列记录。未运行远程 CI，未部署到本机酒馆，未完成 TauriTavern 真机验证。

本轮结果见 `outputs/xitter-qa/verification.json`，素材完整性与 PNG 元数据检查见 `outputs/xitter-release/verification.json`。交付普通 Lite PNG、Tauri 压缩元数据 PNG 和同一素材 ZIP；Lite 仍需按现有流程导入本地素材包，并安装、授权酒馆助手。独立预览 `outputs/xitter-qa/index.html` 仅使用演示帖子和隔离的测试存储。

## 刷新新帖时初始化互动

首页刷新仍为同一次手机生成。新主帖可附 0–3 条公开评论和不超过 8 个实际点赞账号；空互动是有效结果。评论跟随主帖落入原帖子账本，赞按有效账号去重并过滤当前主角、作者和休眠账号。查看单帖新回复与玩家点赞仍走原入口。单帖使用同一套头像和点赞组件，沿左侧时间线展示平级回复，不引入新的多级评论结构。
