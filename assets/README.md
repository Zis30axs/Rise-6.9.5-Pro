把角色卡封面放到此目录，默认文件名为 `cover.png`。必须是正常 PNG 文件。构建脚本仅负责嵌入角色卡元数据，不会自动绘制立绘。

`models/ambient-aircraft.glb` 为用户飞机的远空压缩派生模型，原供已移除的漫游场景使用，已从仓库删除。来源、署名和重建方法见 [`aircraft-sources.md`](aircraft-sources.md)。原始 77 MB 文件不随仓库或 PNG 复制。

道路车辆GLB（原供漫游场景使用，已从仓库删除）：`models/ground-btr82a.glb`、`ground-zbd04a.glb`、`ground-t84.glb`，用户提供源素材的离线压缩派生。署名、文件内声明许可（含BTR非商业限制）与复现记录见[ground-vehicle-sources.md](ground-vehicle-sources.md)；本轮未联网核验元数据授权，未公开发布。

人物GLB（原供漫游场景使用，已从仓库删除）：`characters/soyo.glb`、`deepseek.glb`、`xiaoyang.glb`、`claude.glb`。原压缩包保留在用户下载目录。来源与压缩统计见 [character-sources.md](character-sources.md)，`npc-portraits/` 立绘的署名也沿用它。

NPC静态立绘：`npc-portraits/` 根目录三张透明WebP为原模型的设计参考。按用户确认的“更接近素世的简洁平涂动画风”和后续“完整全身、不截断”要求，图片工具重绘三套九情绪全身图集，最终仅 [expression-atlases-v3](npc-portraits/expression-atlases-v3/README.md) 的三张PNG内嵌同一脚本与角色卡。源图中头顶、手部、裙、双腿和两只鞋均完整；NPC采用静态图切换，没有新增NPC Live2D或运行时3D。提示词、原始输出、参考和哈希均有记录，PNG未经程序画脸、补腿或修图。v1画风稿与v2半身历史版保留，不重复入包。

`story-cg/soyo-bass-practice.webp` 是长崎家音乐角的原创练琴插画。以项目内素世的月之森冬制服立绘为服装参考，用 ImageGen 绘制，按项目设置转为有损 WebP。

上原绯玛丽、广町七深和凑友希那共用原有的 `band-vocalists` 目录。三张全身立绘根据所提供的截图绘制，存于 `characters/band-vocalists/`。正面与侧面 Pico 从 [Afterglow](https://anime.bang-dream.com/bandorichan/character/afterglow/)、[Morfonica](https://anime.bang-dream.com/bandorichan/character/morfonica/) 和 [Roselia](https://anime.bang-dream.com/bandorichan/character/roselia/) 的对应角色图中提取，存于 `travel-pico/residents/`。正面兼作头像。九张图均为本地透明 WebP。人物设定留在 `src/worldbook/band-vocalists.json`，条目暂未启用。

仲町阿拉蕾（梦限大 MewType）与朝日六花（RAISE A SUILEN，LOCK）沿用以上两个目录。两人的正面和左侧面 Pico 取自用户提供的《元祖！BanG Dream Chan》角色页截图，正面兼作头像。全身立绘按截图绘制，阿拉蕾的舞台服另参考[《BanG Dream! Our Notes》角色图](https://s1.biligames.com/fe-static/game-global-bangdreamon/gw/img/img_arale-nakamachi.0930aba5.png)。六张图均为透明 WebP，世界书条目暂未启用。

薇欧拉与宫永野乃花沿用上述目录。薇欧拉使用用户提供的全身立绘，正面和左侧面 Pico 据此绘制。宫永野乃花的两张 Pico 从用户提供的《元祖！BanG Dream Chan》角色页截图提取，全身立绘按截图中的舞台服绘制。六张图均为透明 WebP，正面 Pico 兼作头像。两人的世界书条目暂未启用。
