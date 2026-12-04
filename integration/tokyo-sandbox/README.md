# 3D 沙盘附加包

3D 沙盘是可选附加包。默认地图是二维，出行、看人、进店、步行前往都不依赖沙盘；沙盘只换一种看地图的方式，不承载独有的操作或结算。

## 玩家怎么启用

1. 在“更多选项 → 叙事与界面设置 → 立体沙盘”选择 `unread-city-sandbox.zip`。安装后即启用，可在同处停用、更换或移除。
2. 打开地图，点“立体”切换；点“二维”切回。选择记在本机 `unread-city.map.view.v1`，没有启用附加包时一律按二维处理。
3. 源码预览页自带素材，同一处只有“启用/停用”，默认停用，选择记在本机 `unread-city.sandbox.enabled.v1`。

缺包或素材损坏时静默回到二维，不影响存档与出行；WebGL 不可用时沿用沙盘原有的平面显示，仍可切回二维。主角切换的过渡只在地图处于立体时使用沙盘。

## 组成

| 内容 | 位置 |
| --- | --- |
| 包内素材 | 东京、丰川总裁楼、北京、加州、巴黎市区与机场模型，十张巴黎静态图，`atlas-data.json` 世界轮廓 |
| 素材编号 | `src/runtime/sandbox-pack.ts` 的 `sandboxAssetIds`，与 `scripts/build_sandbox_pack.py` 的 `SOURCES` 一一对应 |
| 安装与缓存 | `scripts/sandbox_asset_loader.js`，数据库 `unread-city-sandbox-v1`，对外接口 `__UC_SANDBOX__` |
| 读取 | `src/frontend/sandbox-assets.ts`；缺素材时 `abandonSandbox()` 回二维 |
| 延迟载入 | `src/frontend/sandbox-loader.ts` 异步载入组件与 `sandbox.css`，首次打开时才执行 |
| 源码预览 | `src/frontend/sandbox-dev-assets.ts`，构建时被替换为空模块 |
| 设置面板 | `src/frontend/SandboxPackSettings.vue` |

包只有数据，不含脚本。安装时逐项核对长度与 SHA-256，全部通过后才生效。角色卡只带清单描述，卡的大小不随模型变化。

## 构建

`npm run build` 的 postbuild（`scripts/build_lite_release.py`）生成 `dist/unread-city-sandbox.zip`，同时核对沙盘素材没有进入 `unread-city-lite-assets.zip`。`npm run lite:build` 随后由 `verify_lite_release.py` 校验两个包。单独打包用 `python scripts/build_sandbox_pack.py`。

东京源模型 `assets/models/unread-city-tokyo-sandbox.glb` 大小 6,230,700 bytes，SHA-256 `89071cb15d5f53e999c437abc038e1484fc26dc074b195a514e8c91345d67956`，登记见 `pack.json`。文件丢失时从当前提交恢复：

```powershell
git restore --source=HEAD -- assets/models/unread-city-tokyo-sandbox.glb
```

## 玩法边界

GLB 只是展示。地点、服务与出行由运行时登记和校验，模型里的建筑不会自动变成可进入的地点。新地点先保证二维地图可用，再视需要给沙盘补外形。
