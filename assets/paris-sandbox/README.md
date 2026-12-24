# 巴黎与戴高乐机场的地图数据

巴黎设有六个市区地点和两个机场地点。实际出行沿既有旅行结算处理日元余额、经过时间和存档位置。

- `places.json` 与 `airport.json` 保存地点名称、位置、说明和原始地图坐标；市区地点在存档中以 `paris-` 为前缀。
- 旅行路线、费用和当地时钟在 `src/runtime/paris.ts`。东京和巴黎共用存档时钟，巴黎的当地时刻由 `Europe/Paris` 换算。
- `backdrops/` 保留原场景背景素材。
- 现用巴黎二维底图由 `src/frontend/flat-map/data.json` 维护，`node scripts/build_flat_maps.mjs` 仅生成原坐标对照。

目录名因数据导入保留。城市及机场 3D 模型、沙盘预览和对应生成工具已经退役。
