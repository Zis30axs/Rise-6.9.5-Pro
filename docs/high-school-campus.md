# 三校校园资料与实现

- 月之森：[游戏地点原图](https://bestdori.com/tool/storyviewer/band/en/303/Chapter-1-Tsukinomori-Girls-Academy)、[官方发布会场景](https://image.gamer.ne.jp/news/2020/20200615/0003cee8c175e43ea18ea724293284600f15/o/10.jpg)。沿用红砖门柱、花纹铁拱、铜钟、树荫石径与青绿色屋顶的构成。
- 花咲川、羽丘：[官方游戏毕业季校园场景](https://graduate-bang-dream.bushimo.jp/#message)。前者参考薄荷绿马赛克、折叠铁门、圆树池、平直校舍；后者参考球灯、白色藤架拱、白墙蓝窗和橙棕塔体。入秋版校门图不保留毕业庆典装饰。
- 资料没有三校总平面。各栋的相邻关系、内部楼层和开门时间为游戏中的校园布局；游戏内的路线和场景只用现有二维和室内系统。正门、地块、入口位置和活动目录见 `src/runtime/high-schools.ts`，学籍和常驻日程见 `high-school-routines.ts`。

学校不设置新学业存档。复习结算到既有学习系统，练习乐器也累计当日学习时长；保健、操场和社团交互沿用原有身心属性、规律训练与剧情交谈。后续可在 `schoolCompletionCg` 按活动 ID 添加完成图。旧月之森门外保留原地点 ID 和位置定义。
