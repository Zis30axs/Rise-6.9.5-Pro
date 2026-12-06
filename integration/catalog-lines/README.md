# 请求目录的紧凑写法

剧情请求里的大目录不再是 `{"id":…,"name":…}` 对象数组，而是 `catalogLines()`（`src/runtime/bridge.ts`）拼出的多行字符串，每行 `英文ID=中文名`：

| 字段 | 每行写法 |
| --- | --- |
| `actionCatalog.destinations` | `id=地点名` |
| `actionCatalog.services` | `id=服务名@地点id,地点id` |
| `actionCatalog.storeItems`（非购物轮）| `id=商品名` |
| `actionCatalog.storeItems`（购物轮）、`store.items` | `id=商品名\|价格\|类别`，一包多件时加 `\|N件装` |
| `actionCatalog.rooms` | `id=房间名@父地点id` |
| `actionCatalog.majors`、`actionCatalog.subjects`（学习轮）| `id=专业名`、`id=科目名@专业id` |
| `stationeryCounter.items` | `id=文具名\|价格` |
| `residentPositionHints` | `id=人名@地点id\|当前活动` |
| `residentProfessions` | `id=人名\|专业id\|职业id\|资格\|经验`，`-` 表示无；没有任何登记的人不列 |

房间互动原来挂在 `rooms[].interactions`，现在单独放在 `actionCatalog.roomInteractions`（当前房间；谈到房间时为全部房间）。STORY_PROTOCOL 的 world_actions 规则里有一句说明上述格式，并要求行动只写 `=` 左边的英文 ID。后端校验不变，照旧只认英文 ID。

按“中日韩字符 1 token、其他 3.2 字符/token”估算，开局状态下这些目录从约 8.7k 降到约 4.5k（购物轮约 9.7k 降到约 5.0k），整个请求约少 4k。
