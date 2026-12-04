# 东京沙盘 GLB 固定源文件

`unread-city-tokyo-sandbox.glb` 为 `lite` 固定离线资源，而不是构建时下载的附件。
模型最初由用户提供，仓库中的版本已更新审判法庭的名称和门牌。
此后的 `npm run build` / `npm run lite:build` 自动校验，并把它打包进选装的 `dist/unread-city-sandbox.zip`。
启用沙盘后，城市沙盘场景从该附加包加载模型。

- 文件：`assets/models/unread-city-tokyo-sandbox.glb`
- 字节：`6230700`
- SHA-256：`89071cb15d5f53e999c437abc038e1484fc26dc074b195a514e8c91345d67956`

原 `ambient-aircraft.glb` 是独立的 Su-30SM「45 Blue」压缩模型，已删除。

未提交源 GLB 时构建必须失败，不能静默产出简化地图冒充新版发行包。
登记见 `integration/tokyo-sandbox/pack.json`。
