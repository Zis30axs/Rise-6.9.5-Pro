# 离线阅读字库

仅存放本项目使用的 WOFF2 子集。源字体及许可如下，字库内的 name 表保留版权及许可，内部名称改为 UC Reading 系列。

| 文件 | 原字体与来源 | 许可 |
| --- | --- | --- |
| screen、screen-more | [霞鹜文楷屏幕阅读版 1.530](https://github.com/lxgw/LxgwWenKai-Screen/releases/tag/v1.530) | [OFL](OFL-screen.txt) |
| pen | [霞鹜文楷 Regular](https://github.com/lxgw/LxgwWenKai/tree/main/fonts/TTF) | [OFL](OFL-wenkai.txt) |
| serif、serif-more、names | [思源宋体 CN Regular、SemiBold](https://github.com/adobe-fonts/source-han-serif/tree/release/SubsetOTF/CN) | [OFL](OFL-serif.txt) |
| sans | [思源黑体 CN Regular](https://github.com/adobe-fonts/source-han-sans/tree/release/SubsetOTF/CN) | [OFL](OFL-sans.txt) |

用 fontTools 子集化并移除 hinting。正文字库含 GB 2312 一级、二级汉字和项目补字，按常用字和扩展字分片。姓名用字来自 dialogue-inks.ts，界面字库取自项目文本。新增姓名或文案时可更新相应分片，缺少的字符由设备字体补齐。许可随字库保存，不能独立销售字体。

源文件 SHA-256

- LXGWWenKaiScreen.ttf — abd13364163e3cd84372b333f2fdcee9efb848634668f1c0ce5788dcd059ee61
- LXGWWenKai-Regular.ttf — 2d73eea94ad808999d90c0000c239a84a33b09d4bc6ab6c5b8bbf1eda8a7fc8b
- SourceHanSerifCN-Regular.otf — 3754ea669c530e2473354f8f6d9f79680a44d7e26ec7d00eeabee4a7e0753c5d
- SourceHanSerifCN-SemiBold.otf — 50d3f12201ce2dd840650b6bfa47ebb8572ecf767eec0e5ccb20a247b5bfa805
- SourceHanSansCN-Regular.otf — e2bc8a2e7f37474b774fff8db758681ece40bb6947a90d571bce9dd60671a8e4
