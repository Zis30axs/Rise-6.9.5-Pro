# 加州离线地图数据

- `sandbox.json` 是原地理数据集，保留地标、坐标、路线和轮廓数据用于历史地图坐标对照，不规定游戏费用或时间。
- `planar-land.json` 是原模型的平面陆地轮廓，由退役前的 `californiaLand()` 算法一次性等值提取，共 6 个轮廓（197 个点）。保留实际绘图所需的轮廓顺序和精度，包括湾区地形裁切、岛屿及孔洞；与 `sandbox.json` 一起作为二维对照编译的数据源，不再依赖 GLB。
- `sfo-aerial.webp` 是旧金山机场俯瞰图，用于平面地图地点卡片。剧情场景不变。

现用加州底图在 `src/frontend/flat-map/data.json` 单独维护；其 `atlasLayers`、地点坐标和路线折线使用独立的地图坐标。`node scripts/build_flat_maps.mjs` 生成原坐标对照，不覆盖现用地图。旧 3D 模型、渲染器和专属包已退役。
