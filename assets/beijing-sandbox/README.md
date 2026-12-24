# 北京离线地图数据

- `sandbox.json` 保留既有地点、分类、路线和公共坐标数据，供 `src/runtime/beijing.ts` 和源几何对照脚本使用；实际的游戏费用、时间、地点规则仍由运行时决定。
- `planar-geometry.json` 保存原模型脚本中地图对照编译器读取的 19 个绿地、9 个湖泊和 12 段主要道路的平面数据。这些数据已从原先的 Python 字面量等值提取，编译不再需要 Blender、Python 或 GLB 网格。
- 现用北京二维底图由 `src/frontend/flat-map/data.json` 独立维护，`node scripts/build_flat_maps.mjs` 可导出旧坐标对照，不覆盖现用地图。

目录名因现有数据导入保留。3D 沙盘模型、制作脚本、缩略图和专属离线包已经退役。
